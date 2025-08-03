import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';

const DriverDashboard = () => {
  const [activeTab, setActiveTab] = useState('all-rides');
  const [allRides, setAllRides] = useState([]);
  const [myRides, setMyRides] = useState([]);
  const [ridePassengers, setRidePassengers] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [formData, setFormData] = useState({
    departureLocation: '',
    destination: '',
    dateTime: '',
    price: '',
    seatsAvailable: '8', // Default to 8 seats
  });
  const [formErrors, setFormErrors] = useState({});

  const { user, logout } = useAuth();

  useEffect(() => {
    if (activeTab === 'all-rides') {
      fetchAllRides();
    } else if (activeTab === 'my-rides') {
      fetchMyRides();
    }
  }, [activeTab]);

  const showMessage = (msg, type = 'success') => {
    setMessage(msg);
    setMessageType(type);
    setTimeout(() => {
      setMessage('');
      setMessageType('');
    }, 3000);
  };

  const cancelRide = async (rideId, rideInfo) => {
    const confirmMessage = `Are you sure you want to cancel the ride from ${rideInfo.from} to ${rideInfo.to}?\n\nThis action cannot be undone and will notify all passengers who booked this ride.`;
    
    if (!window.confirm(confirmMessage)) {
      return;
    }

    try {
      const response = await axios.delete(`/rides/${rideId}`);
      showMessage(response.data.message);
      fetchMyRides();
      if (activeTab === 'all-rides') {
        fetchAllRides();
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Error cancelling ride';
      showMessage(errorMsg, 'error');
    }
  };

  const fetchAllRides = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/rides');
      setAllRides(response.data);
    } catch (error) {
      console.error('Error fetching rides:', error);
      showMessage('Error fetching rides', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchMyRides = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/rides/my-rides');
      setMyRides(response.data);
      
      // Fetch passengers for each ride
      const passengersPromises = response.data.map(ride => 
        fetchRidePassengers(ride.id)
      );
      await Promise.all(passengersPromises);
    } catch (error) {
      console.error('Error fetching my rides:', error);
      showMessage('Error fetching your rides', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchRidePassengers = async (rideId) => {
    try {
      const response = await axios.get(`/rides/${rideId}/passengers`);
      setRidePassengers(prev => ({
        ...prev,
        [rideId]: response.data
      }));
    } catch (error) {
      console.error(`Error fetching passengers for ride ${rideId}:`, error);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const errors = {};
    
    if (!formData.departureLocation.trim()) {
      errors.departureLocation = 'Departure location is required';
    }
    
    if (!formData.destination.trim()) {
      errors.destination = 'Destination is required';
    }
    
    if (!formData.dateTime) {
      errors.dateTime = 'Date and time is required';
    } else {
      const rideDate = new Date(formData.dateTime);
      if (rideDate <= new Date()) {
        errors.dateTime = 'Date and time must be in the future';
      }
    }
    
    if (!formData.price) {
      errors.price = 'Price is required';
    } else if (parseFloat(formData.price) <= 0) {
      errors.price = 'Price must be greater than 0';
    }

    if (!formData.seatsAvailable) {
      errors.seatsAvailable = 'Number of seats is required';
    } else if (!Number.isInteger(Number(formData.seatsAvailable)) || Number(formData.seatsAvailable) <= 0 || Number(formData.seatsAvailable) > 8) {
      errors.seatsAvailable = 'Seats must be between 1 and 8';
    }
    
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    
    try {
      setLoading(true);
      await axios.post('/rides', formData);
      showMessage('Ride created successfully!');
      setFormData({
        departureLocation: '',
        destination: '',
        dateTime: '',
        price: '',
        seatsAvailable: '8',
      });
      setActiveTab('my-rides');
      fetchMyRides();
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Error creating ride';
      showMessage(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const formatDateTime = (dateTime) => {
    return new Date(dateTime).toLocaleString();
  };

  const formatPrice = (price) => {
    return `$${parseFloat(price).toFixed(2)}`;
  };

  const isRidePast = (dateTime) => {
    return new Date(dateTime) < new Date();
  };

  const getCurrentDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  const canCancelRide = (dateTime) => {
    const rideDate = new Date(dateTime);
    const twoHoursFromNow = new Date(Date.now() + 2 * 60 * 60 * 1000);
    return rideDate > twoHoursFromNow;
  };

  const getSeatsInfo = (ride) => {
  const seatsAvailable = ride.seats_available || 0;
  const totalSeats = ride.seats_total || 0;
  const seatsBooked = totalSeats - seatsAvailable;
  return { seatsBooked, seatsAvailable, totalSeats };
};


  const renderSeatsDisplay = (ride) => {
    const { seatsBooked, seatsAvailable, totalSeats } = getSeatsInfo(ride);
    
    return (
      <div className="ride-detail">
        <span className="detail-label">Seats</span>
        <span className="detail-value">
          {seatsAvailable} available of {totalSeats} total
          {seatsBooked > 0 && (
            <span style={{ color: '#e53e3e', fontSize: '0.9em', marginLeft: '8px' }}>
              ({seatsBooked} booked)
            </span>
          )}
        </span>
      </div>
    );
  };

  const renderRideCard = (ride, showPassengers = false, showCancelButton = false) => (
    <div key={ride.id} className="ride-card">
      <div className="ride-header">
        <div className="ride-route">
          {ride.departure_location} → {ride.destination}
        </div>
        <div className="ride-price">{formatPrice(ride.price)}</div>
      </div>
      
      <div className="ride-details">
        <div className="ride-detail">
          <span className="detail-label">Driver</span>
          <span className="detail-value">{ride.driver_name}</span>
        </div>
        <div className="ride-detail">
          <span className="detail-label">Date & Time</span>
          <span className="detail-value">{formatDateTime(ride.date_time)}</span>
        </div>
        <div className="ride-detail">
          <span className="detail-label">Car</span>
          <span className="detail-value">{ride.car_color} {ride.car_model}</span>
        </div>
        <div className="ride-detail">
          <span className="detail-label">License</span>
          <span className="detail-value">{ride.license_number}</span>
        </div>
        {renderSeatsDisplay(ride)}
        {ride.driver_phone && (
          <div className="ride-detail">
            <span className="detail-label">Driver Phone</span>
            <span className="detail-value">{ride.driver_phone}</span>
          </div>
        )}
      </div>
      
      {showPassengers && ridePassengers[ride.id] && (
        <div style={{ marginTop: '16px', padding: '16px', backgroundColor: '#f7fafc', borderRadius: '8px' }}>
          <h4 style={{ marginBottom: '12px', color: '#2d3748' }}>
            Passengers ({ridePassengers[ride.id].length})
          </h4>
          {ridePassengers[ride.id].length === 0 ? (
            <p style={{ color: '#718096', fontStyle: 'italic' }}>No passengers booked yet</p>
          ) : (
            <div>
              {ridePassengers[ride.id].map((passenger, index) => (
                <div key={index} style={{ marginBottom: '8px', padding: '8px', backgroundColor: 'white', borderRadius: '6px' }}>
                  <strong>{passenger.passenger_name}</strong> - {passenger.passenger_phone}
                  <br />
                  <span style={{ color: '#667eea', fontWeight: '500' }}>
                    Seats booked: {passenger.seats_booked}
                  </span>
                  <br />
                  <small style={{ color: '#718096' }}>
                    Booked on: {formatDateTime(passenger.booking_date)}
                  </small>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      
      {showCancelButton && canCancelRide(ride.date_time) && (
        <div className="ride-actions">
          <button 
            className="btn btn-danger"
            onClick={() => cancelRide(ride.id, {
              from: ride.departure_location,
              to: ride.destination
            })}
          >
            Cancel Ride
          </button>
        </div>
      )}
      
      {isRidePast(ride.date_time) && (
        <div className="ride-actions">
          <span style={{ color: '#718096', fontStyle: 'italic' }}>
            This ride has already passed
          </span>
        </div>
      )}
      
      {showCancelButton && !canCancelRide(ride.date_time) && !isRidePast(ride.date_time) && (
        <div className="ride-actions">
          <span style={{ color: '#e53e3e', fontStyle: 'italic', fontSize: '0.9rem' }}>
            Cannot cancel - less than 2 hours before departure
          </span>
        </div>
      )}
    </div>
  );

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div className="container">
          <h1 className="dashboard-title">Driver Dashboard</h1>
          <div className="user-info">
            <span className="user-name">Welcome, {user?.fullName}</span>
            <button className="btn btn-secondary" onClick={logout}>
              Logout
            </button>
          </div>
        </div>
      </div>

      <div className="container">
        {message && (
          <div className={`${messageType === 'error' ? 'error-message' : 'success-message'}`}>
            {message}
          </div>
        )}

        <div className="nav-tabs">
          <button
            className={`nav-tab ${activeTab === 'all-rides' ? 'active' : ''}`}
            onClick={() => setActiveTab('all-rides')}
          >
            All Rides
          </button>
          <button
            className={`nav-tab ${activeTab === 'create-ride' ? 'active' : ''}`}
            onClick={() => setActiveTab('create-ride')}
          >
            Create Ride
          </button>
          <button
            className={`nav-tab ${activeTab === 'my-rides' ? 'active' : ''}`}
            onClick={() => setActiveTab('my-rides')}
          >
            My Created Rides
          </button>
        </div>

        {activeTab === 'all-rides' && (
          <div className="card">
            <h3>Available Rides</h3>
            {loading ? (
              <p>Loading rides...</p>
            ) : allRides.length === 0 ? (
              <div className="empty-state">
                <h3>No rides available</h3>
                <p>Be the first to create a ride!</p>
              </div>
            ) : (
              <div>
                {allRides.map((ride) => renderRideCard(ride, false))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'create-ride' && (
          <div className="card">
            <h3>Create New Ride</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="departureLocation">Departure Location:</label>
                  <input
                    type="text"
                    id="departureLocation"
                    name="departureLocation"
                    value={formData.departureLocation}
                    onChange={handleInputChange}
                    placeholder="e.g., Downtown Vancouver"
                    required
                  />
                  {formErrors.departureLocation && (
                    <div className="error-message">{formErrors.departureLocation}</div>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="destination">Destination:</label>
                  <input
                    type="text"
                    id="destination"
                    name="destination"
                    value={formData.destination}
                    onChange={handleInputChange}
                    placeholder="e.g., Richmond"
                    required
                  />
                  {formErrors.destination && (
                    <div className="error-message">{formErrors.destination}</div>
                  )}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="dateTime">Date & Time:</label>
                  <input
                    type="datetime-local"
                    id="dateTime"
                    name="dateTime"
                    value={formData.dateTime}
                    onChange={handleInputChange}
                    min={getCurrentDateTime()}
                    required
                  />
                  {formErrors.dateTime && (
                    <div className="error-message">{formErrors.dateTime}</div>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="price">Price ($):</label>
                  <input
                    type="number"
                    id="price"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    placeholder="e.g., 25.00"
                    min="0"
                    step="0.01"
                    required
                  />
                  {formErrors.price && (
                    <div className="error-message">{formErrors.price}</div>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="seatsAvailable">Number of Seats Available:</label>
                  <select
                    id="seatsAvailable"
                    name="seatsAvailable"
                    value={formData.seatsAvailable}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">Select seats</option>
                    <option value="1">1 seat</option>
                    <option value="2">2 seats</option>
                    <option value="3">3 seats</option>
                    <option value="4">4 seats</option>
                    <option value="5">5 seats</option>
                    <option value="6">6 seats</option>
                    <option value="7">7 seats</option>
                    <option value="8">8 seats</option>
                  </select>
                  {formErrors.seatsAvailable && (
                    <div className="error-message">{formErrors.seatsAvailable}</div>
                  )}
                </div>
              </div>

              <div className="form-section">
                <h4 style={{ marginBottom: '16px', color: '#4a5568' }}>Vehicle Information (Auto-filled)</h4>
                <div className="form-row">
                  <div className="form-group">
                    <label>Car Model:</label>
                    <input
                      type="text"
                      value={user?.carModel || ''}
                      disabled
                      style={{ backgroundColor: '#f7fafc', color: '#718096' }}
                    />
                  </div>
                  <div className="form-group">
                    <label>Car Color:</label>
                    <input
                      type="text"
                      value={user?.carColor || ''}
                      disabled
                      style={{ backgroundColor: '#f7fafc', color: '#718096' }}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>License Number:</label>
                  <input
                    type="text"
                    value={user?.licenseNumber || ''}
                    disabled
                    style={{ backgroundColor: '#f7fafc', color: '#718096' }}
                  />
                </div>
              </div>

              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? 'Creating Ride...' : 'Create Ride'}
              </button>
            </form>
          </div>
        )}

        {activeTab === 'my-rides' && (
          <div className="card">
            <h3>My Created Rides</h3>
            {loading ? (
              <p>Loading your rides...</p>
            ) : myRides.length === 0 ? (
              <div className="empty-state">
                <h3>No rides created yet</h3>
                <p>Create your first ride to start offering rides to passengers!</p>
              </div>
            ) : (
              <div>
                {myRides.map((ride) => renderRideCard(ride, true, true))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default DriverDashboard;