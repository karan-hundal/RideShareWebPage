const express = require('express');
const db = require('../config/database');
const { authenticateToken, authorizeRole } = require('../middleware/auth');
const sendEmail = require('../utils/email');

const router = express.Router();

/**
 * Book a ride with seat selection
 */
router.post('/', authenticateToken, authorizeRole(['passenger']), async (req, res) => {
  let connection;
  try {
    const { rideId, seatsRequested } = req.body;

    // Validate inputs
    if (!rideId || !Number.isInteger(seatsRequested) || seatsRequested < 1) {
      return res.status(400).json({ message: 'Ride ID and valid number of seats are required' });
    }

    // Get connection and begin transaction
    connection = await db.getConnection();
    await connection.beginTransaction();

    // Lock the ride row to prevent race conditions
    const [ride] = await connection.execute(
      'SELECT * FROM rides WHERE id = ? AND date_time > NOW() FOR UPDATE',
      [rideId]
    );
    if (ride.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ message: 'Ride not found or has already passed' });
    }

    const availableSeats = ride[0].seats_available;
    if (availableSeats <= 0) {
      await connection.rollback();
      connection.release();
      return res.status(400).json({ message: 'No seats available for this ride' });
    }
    if (seatsRequested > availableSeats) {
      await connection.rollback();
      connection.release();
      return res.status(400).json({ message: `Only ${availableSeats} seat(s) available` });
    }

    // Check if passenger already booked this ride
    const [existingBooking] = await connection.execute(
      'SELECT id FROM bookings WHERE ride_id = ? AND passenger_id = ?',
      [rideId, req.user.id]
    );
    if (existingBooking.length > 0) {
      await connection.rollback();
      connection.release();
      return res.status(400).json({ message: 'You have already booked this ride' });
    }

    // Get passenger details
    const [passenger] = await connection.execute(
      'SELECT full_name, phone_number, email FROM passengers WHERE id = ?',
      [req.user.id]
    );
    if (passenger.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ message: 'Passenger not found' });
    }
    const { full_name, phone_number, email } = passenger[0];

    // Create booking & decrement seat count
    const [result] = await connection.execute(
      'INSERT INTO bookings (ride_id, passenger_id, passenger_name, passenger_phone, seats_booked) VALUES (?, ?, ?, ?, ?)',
      [rideId, req.user.id, full_name, phone_number, seatsRequested]
    );
    await connection.execute(
      'UPDATE rides SET seats_available = seats_available - ? WHERE id = ?',
      [seatsRequested, rideId]
    );

    await connection.commit();
    connection.release();

    // Send booking confirmation email
    const rideInfo = ride[0];
    const subject = 'Booking Confirmation - Your Ride is Booked';
    const text = `Hello ${full_name},

Your booking for ${seatsRequested} seat(s) from ${rideInfo.departure_location} to ${rideInfo.destination} on ${new Date(rideInfo.date_time).toLocaleString()} has been confirmed.

Thank you for choosing our Ride Sharing platform!

Best regards,
Ride Sharing Team`;

    sendEmail(email, subject, text).catch(err => console.error('Error sending booking confirmation email:', err));

    return res.status(201).json({ 
      message: 'Ride booked successfully', 
      bookingId: result.insertId,
      seatsBooked: seatsRequested
    });
  } catch (error) {
    if (connection) {
      try { await connection.rollback(); connection.release(); } catch (e) {}
    }
    console.error('Error booking ride:', error);
    return res.status(500).json({ message: 'Server error while booking ride' });
  }
});

/**
 * Cancel a booking → increase seat count
 */
router.delete('/:bookingId', authenticateToken, authorizeRole(['passenger']), async (req, res) => {
  let connection;
  try {
    const { bookingId } = req.params;

    connection = await db.getConnection();
    await connection.beginTransaction();

    // Get booking info with lock
    const [booking] = await connection.execute(`
      SELECT b.*, r.date_time, r.departure_location, r.destination, r.id AS ride_id, p.email as passenger_email, b.passenger_name
      FROM bookings b 
      JOIN rides r ON b.ride_id = r.id 
      JOIN passengers p ON b.passenger_id = p.id
      WHERE b.id = ? AND b.passenger_id = ? FOR UPDATE`,
      [bookingId, req.user.id]
    );
    if (booking.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ message: 'Booking not found or unauthorized' });
    }

    const rideDate = new Date(booking[0].date_time);
    const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);
    if (rideDate <= oneHourFromNow) {
      await connection.rollback();
      connection.release();
      return res.status(400).json({ message: 'Cannot cancel booking less than 1 hour before departure' });
    }

    // Delete booking & increment seats
    await connection.execute('DELETE FROM bookings WHERE id = ?', [bookingId]);
    await connection.execute('UPDATE rides SET seats_available = seats_available + ? WHERE id = ?', [booking[0].seats_booked, booking[0].ride_id]);

    await connection.commit();
    connection.release();

    // Send cancellation email
    const { passenger_email, passenger_name, departure_location, destination, date_time, seats_booked } = booking[0];
    const subject = 'Booking Cancellation - Your Ride Has Been Cancelled';
    const text = `Hello ${passenger_name},

Your booking for ${seats_booked} seat(s) for the ride from ${departure_location} to ${destination} on ${new Date(date_time).toLocaleString()} has been cancelled.

Best regards,
Ride Sharing Team`;
    sendEmail(passenger_email, subject, text).catch(err => console.error('Error sending booking cancellation email:', err));

    return res.json({ 
      message: 'Booking cancelled successfully',
      seatsFreed: booking[0].seats_booked
    });
  } catch (error) {
    if (connection) {
      try { await connection.rollback(); connection.release(); } catch (e) {}
    }
    console.error('Error cancelling booking:', error);
    return res.status(500).json({ message: 'Server error while cancelling booking' });
  }
});

/**
 * Get all bookings for a specific ride (drivers only)
 */
router.get('/ride/:rideId', authenticateToken, authorizeRole(['driver']), async (req, res) => {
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

    // Get all bookings for this ride
    const [bookings] = await db.execute(`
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

    return res.json(bookings);
  } catch (error) {
    console.error('Error fetching ride bookings:', error);
    return res.status(500).json({ message: 'Server error while fetching bookings' });
  }
});

module.exports = router;
