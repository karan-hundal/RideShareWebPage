const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// Validation rules for creating a ride
const createRideValidation = [
  body('departureLocation').trim().isLength({ min: 2 }).withMessage('Departure location is required'),
  body('destination').trim().isLength({ min: 2 }).withMessage('Destination is required'),
  body('dateTime').isISO8601().withMessage('Valid date and time is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('seatsAvailable').isInt({ min: 1, max: 8 }).withMessage('Seats available must be between 1 and 8'),
];

// Get all available rides
router.get('/', authenticateToken, authorizeRole(['passenger', 'driver']), async (req, res) => {
  try {
    const [rides] = await db.execute(`
      SELECT 
        r.id, r.departure_location, r.destination, r.date_time, r.price, 
        r.car_model, r.car_color, r.license_number,
        r.seats_available, r.seats_total,
        d.full_name as driver_name,
        d.phone_number as driver_phone,
        COALESCE(b.seats_booked, 0) AS seats_booked
      FROM rides r
      JOIN drivers d ON r.driver_id = d.id
      LEFT JOIN bookings b ON b.ride_id = r.id AND b.passenger_id = ?
      WHERE r.date_time > NOW()
      ORDER BY r.date_time ASC
    `, [req.user.id]);

    res.json(rides);
  } catch (error) {
    console.error('Error fetching rides:', error);
    res.status(500).json({ message: 'Server error while fetching rides' });
  }
});


// Search rides by destination
router.get('/search', async (req, res) => {
  try {
    const { destination } = req.query;
    
    if (!destination) {
      return res.status(400).json({ message: 'Destination parameter is required' });
    }

    const [rides] = await db.execute(`
      SELECT 
        r.*,
        d.full_name as driver_name,
        d.phone_number as driver_phone,
        (SELECT COUNT(*) FROM bookings WHERE ride_id = r.id) as total_bookings,
        (SELECT COALESCE(SUM(seats_booked), 0) FROM bookings WHERE ride_id = r.id) as seats_booked
      FROM rides r
      JOIN drivers d ON r.driver_id = d.id
      WHERE r.destination LIKE ? AND r.date_time > NOW()
      ORDER BY r.date_time ASC
    `, [`%${destination}%`]);

    res.json(rides);
  } catch (error) {
    console.error('Error searching rides:', error);
    res.status(500).json({ message: 'Server error while searching rides' });
  }
});

// Get rides created by a specific driver
router.get('/my-rides', authenticateToken, authorizeRole(['driver']), async (req, res) => {
  try {
    const [rides] = await db.execute(`
      SELECT 
        r.*,
        d.full_name as driver_name,
        (SELECT COUNT(*) FROM bookings WHERE ride_id = r.id) as total_bookings,
        (SELECT COALESCE(SUM(seats_booked), 0) FROM bookings WHERE ride_id = r.id) as seats_booked
      FROM rides r
      JOIN drivers d ON r.driver_id = d.id
      WHERE r.driver_id = ?
      ORDER BY r.date_time DESC
    `, [req.user.id]);

    res.json(rides);
  } catch (error) {
    console.error('Error fetching driver rides:', error);
    res.status(500).json({ message: 'Server error while fetching your rides' });
  }
});

// Get rides booked by a passenger
router.get('/my-bookings', authenticateToken, authorizeRole(['passenger']), async (req, res) => {
  try {
    const [bookings] = await db.execute(`
      SELECT 
        r.*,
        d.full_name as driver_name,
        d.phone_number as driver_phone,
        b.id AS booking_id,
        b.booking_date,
        b.seats_booked
      FROM bookings b
      JOIN rides r ON b.ride_id = r.id
      JOIN drivers d ON r.driver_id = d.id
      WHERE b.passenger_id = ?
      ORDER BY r.date_time DESC
    `, [req.user.id]);

    res.json(bookings);
  } catch (error) {
    console.error('Error fetching passenger bookings:', error);
    res.status(500).json({ message: 'Server error while fetching your bookings' });
  }
});

// Create a new ride (drivers only)
router.post('/', authenticateToken, authorizeRole(['driver']), createRideValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { departureLocation, destination, dateTime, price, seatsAvailable } = req.body;

    // Get driver details
    const [driver] = await db.execute(
      'SELECT car_model, car_color, license_number FROM drivers WHERE id = ?',
      [req.user.id]
    );
    if (driver.length === 0) return res.status(404).json({ message: 'Driver not found' });

    const { car_model, car_color, license_number } = driver[0];
    const rideDate = new Date(dateTime);
    if (rideDate <= new Date()) return res.status(400).json({ message: 'Ride date must be in the future' });

    // Insert new ride with seats
    const [result] = await db.execute(
  'INSERT INTO rides (driver_id, departure_location, destination, date_time, price, car_model, car_color, license_number, seats_available, seats_total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  [req.user.id, departureLocation, destination, dateTime, price, car_model, car_color, license_number, seatsAvailable, seatsAvailable]
);


    res.status(201).json({ 
      message: 'Ride created successfully', 
      rideId: result.insertId,
      seatsAvailable 
    });
  } catch (error) {
    console.error('Error creating ride:', error);
    res.status(500).json({ message: 'Server error while creating ride' });
  }
});

// Get passengers for a specific ride (drivers only)
router.get('/:rideId/passengers', authenticateToken, authorizeRole(['driver']), async (req, res) => {
  try {
    const { rideId } = req.params;

    // Verify that the ride belongs to the requesting driver
    const [ride] = await db.execute(
      'SELECT driver_id FROM rides WHERE id = ?',
      [rideId]
    );

    if (ride.length === 0) {
      return res.status(404).json({ message: 'Ride not found' });
    }

    if (ride[0].driver_id !== req.user.id) {
      return res.status(403).json({ message: 'Access denied. This ride does not belong to you.' });
    }

    // Get passengers who booked this ride
    const [passengers] = await db.execute(`
      SELECT 
        b.id as booking_id,
        b.passenger_name,
        b.passenger_phone,
        b.seats_booked,
        b.booking_date,
        p.email as passenger_email
      FROM bookings b
      JOIN passengers p ON b.passenger_id = p.id
      WHERE b.ride_id = ?
      ORDER BY b.booking_date ASC
    `, [rideId]);

    res.json(passengers);
  } catch (error) {
    console.error('Error fetching ride passengers:', error);
    res.status(500).json({ message: 'Server error while fetching passengers' });
  }
});

router.delete('/:rideId', authenticateToken, authorizeRole(['driver']), async (req, res) => {
  try {
    const { rideId } = req.params;

    // Check if ride exists and belongs to the requesting driver
    const [ride] = await db.execute(
      'SELECT * FROM rides WHERE id = ? AND driver_id = ?',
      [rideId, req.user.id]
    );

    if (ride.length === 0) {
      return res.status(404).json({ message: 'Ride not found or you do not have permission to cancel this ride' });
    }

    // Check if the ride is still in the future
    const rideDate = new Date(ride[0].date_time);
    if (rideDate <= new Date()) {
      return res.status(400).json({ message: 'Cannot cancel rides that have already passed' });
    }

    // Check if anyone has booked this ride
    const [bookings] = await db.execute(
      'SELECT COUNT(*) as booking_count FROM bookings WHERE ride_id = ?',
      [rideId]
    );

    const hasBookings = bookings[0].booking_count > 0;

    // Delete the ride (this will also delete associated bookings due to CASCADE)
    await db.execute('DELETE FROM rides WHERE id = ?', [rideId]);

    const message = hasBookings 
      ? 'Ride cancelled successfully. All passengers have been notified.'
      : 'Ride cancelled successfully.';

    res.json({ message, hadBookings: hasBookings });
  } catch (error) {
    console.error('Error cancelling ride:', error);
    res.status(500).json({ message: 'Server error while cancelling ride' });
  }
});

module.exports = router;