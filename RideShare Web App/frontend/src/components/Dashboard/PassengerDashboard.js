import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';

const PassengerDashboard = () => {
  const [activeTab, setActiveTab] = useState('all-rides');
  const [allRides, setAllRides] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredRides, setFilteredRides] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [selectedSeats, setSelectedSeats] = useState({});
  const [bookingLoading, setBookingLoading] = useState({});

  const { user, logout } = useAuth();

const handleLogout = () => {
  logout();
  setMyBookings([]);
  setAllRides([]);
  setFilteredRides([]);
};

  useEffect(() => {
    if (activeTab === 'all-rides') {
      fetchAllRides();
    } else if (activeTab === 'my-bookings') {
      fetchMyBookings();
    }
  }, [activeTab]);

  useEffect(() => {
    if (searchTerm.trim()) {
      searchRides();
    } else {
      setFilteredRides(allRides);
    }
  }, [searchTerm, allRides]);

  const showMessage = (msg, type = 'success') => {
    setMessage(msg);
    setMessageType(type);
    setTimeout(() => {
      setMessage('');
      setMessageType('');
    }, 3000);
  };

  const fetchAllRides = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/rides', {
  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
});

      setAllRides(response.data);
      setFilteredRides(response.data);
      
      // Initialize selectedSeats for each ride
      const initialSeats = {};
      response.data.forEach(ride => {
        if (ride.seats_available > 0) {
          initialSeats[ride.id] = 1; // Default to 1 seat
        }
      });
      setSelectedSeats(initialSeats);
    } catch (error) {
      console.error('Error fetching rides:', error);
      showMessage('Error fetching rides', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchMyBookings = async () => {
  try {
    setLoading(true);
    const response = await axios.get('/rides/my-bookings', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    setMyBookings(response.data);
  } catch (error) {
    console.error('Error fetching bookings:', error);
    showMessage('Error fetching your bookings', 'error');
  } finally {
    setLoading(false);
  }
};


  const searchRides = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/rides/search?destination=${encodeURIComponent(searchTerm)}`);
      setFilteredRides(response.data);
      
      // Update selectedSeats for search results
      const initialSeats = {};
      response.data.forEach(ride => {
        if (ride.seats_available > 0) {
          initialSeats[ride.id] = selectedSeats[ride.id] || 1;
        }
      });
      setSelectedSeats(prev => ({ ...prev, ...initialSeats }));
    } catch (error) {
      console.error('Error searching rides:', error);
      showMessage('Error searching rides', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSeatSelection = (rideId, seats) => {
    setSelectedSeats(prev => ({
      ...prev,
      [rideId]: parseInt(seats)
    }));
  };

  const bookRide = async (rideId) => {
    try {
      setBookingLoading(prev => ({ ...prev, [rideId]: true }));
      const seatsRequested = selectedSeats[rideId] || 1;
      
      await axios.post('/bookings', { 
  rideId, 
  seatsRequested 
}, {
  headers: { Authorization: `Bearer ${user?.token}` },
});

      
      showMessage(`Ride booked successfully! ${seatsRequested} seat(s) reserved.`);
      fetchAllRides(); // Refresh ride list to update available seats
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Error booking ride';
      showMessage(errorMsg, 'error');
    } finally {
      setBookingLoading(prev => ({ ...prev, [rideId]: false }));
    }
  };

  const cancelBooking = async (bookingId, rideInfo) => {
    if (!window.confirm(`Are you sure you want to cancel your booking for the ride from ${rideInfo.from} to ${rideInfo.to}?`)) {
      return;
    }

    try {
      const response = await axios.delete(`/bookings/${bookingId}`, {
  headers: { Authorization: `Bearer ${user?.token}` },
});

      showMessage(response.data.message);
      fetchMyBookings();
    } catch (error) {
      const errorMsg = error.response?.data?.message || 'Error cancelling booking';
      showMessage(errorMsg, 'error');
    }
  };

  const formatDateTime = (dateTime) => new Date(dateTime).toLocaleString();
  const formatPrice = (price) => `$${parseFloat(price).toFixed(2)}`;
  const isRidePast = (dateTime) => new Date(dateTime) < new Date();
  const canCancelBooking = (dateTime) => {
    const rideDate = new Date(dateTime);
    const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);
    return rideDate > oneHourFromNow;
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
          <span style={{ color: seatsAvailable > 0 ? '#38a169' : '#e53e3e', fontWeight: '600' }}>
            {seatsAvailable} available
          </span>
          {' '}of {totalSeats} total
          {seatsBooked > 0 && (
            <span style={{ color: '#718096', fontSize: '0.9em', marginLeft: '8px' }}>
              ({seatsBooked} booked)
            </span>
          )}
        </span>
      </div>
    );
  };

  const renderSeatSelection = (ride) => {
    const availableSeats = ride.seats_available;
    if (availableSeats <= 0) return null;

    const maxSeats = Math.min(availableSeats, 8); // Limit to 8 seats per booking
    const options = [];
    
    for (let i = 1; i <= maxSeats; i++) {
      options.push(
        <option key={i} value={i}>
          {i} seat{i > 1 ? 's' : ''} - {formatPrice(ride.price * i)}
        </option>
      );
    }

    return (
      <div className="seat-selection" style={{ marginTop: '12px', marginBottom: '12px' }}>
        <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500', color: '#4a5568' }}>
          Select number of seats:
        </label>
        <select
          value={selectedSeats[ride.id] || 1}
          onChange={(e) => handleSeatSelection(ride.id, e.target.value)}
          style={{
            padding: '8px 12px',
            borderRadius: '6px',
            border: '2px solid #e2e8f0',
            fontSize: '14px',
            backgroundColor: 'white',
            cursor: 'pointer'
          }}
        >
          {options}
        </select>
      </div>
    );
  };

  const renderRideCard = (ride, showBookButton = true, isBooking = false) => (
    <div key={ride.id} className="ride-card">
      <div className="ride-header">
        <div className="ride-route">{ride.departure_location} → {ride.destination}</div>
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
        {ride.booking_date && (
          <div className="ride-detail">
            <span className="detail-label">Booked On</span>
            <span className="detail-value">{formatDateTime(ride.booking_date)}</span>
          </div>
        )}
        {ride.seats_booked && (
          <div className="ride-detail">
            <span className="detail-label">Your Seats</span>
            <span className="detail-value" style={{ color: '#667eea', fontWeight: '600' }}>
              {ride.seats_booked ?? 0} seat{(ride.seats_booked ?? 0) !== 1 ? 's' : ''}
            </span>
          </div>
        )}
      </div>

      {showBookButton && !isRidePast(ride.date_time) && ride.seats_available > 0 && (
        <div>
          {renderSeatSelection(ride)}
          <div className="ride-actions">
            <button 
              className="btn btn-primary" 
              onClick={() => bookRide(ride.id)}
              disabled={bookingLoading[ride.id]}
            >
              {bookingLoading[ride.id] ? 'Booking...' : 
               `Book ${selectedSeats[ride.id] || 1} Seat${(selectedSeats[ride.id] || 1) > 1 ? 's' : ''}`}
            </button>
          </div>
        </div>
      )}

      {showBookButton && !isRidePast(ride.date_time) && ride.seats_available <= 0 && (
        <div className="ride-actions">
          <span style={{ color: '#e53e3e', fontStyle: 'italic' }}>
            Fully booked - No seats available
          </span>
        </div>
      )}

      {isBooking && canCancelBooking(ride.date_time) && (
        <div className="ride-actions">
          <button
            className="btn btn-danger"
            onClick={() => cancelBooking(ride.booking_id, { from: ride.departure_location, to: ride.destination })}
          >
            Cancel Booking
          </button>
        </div>
      )}

      {isRidePast(ride.date_time) && (
        <div className="ride-actions">
          <span style={{ color: '#718096', fontStyle: 'italic' }}>
            {isBooking ? 'This ride has completed' : 'This ride has already passed'}
          </span>
        </div>
      )}

      {isBooking && !canCancelBooking(ride.date_time) && !isRidePast(ride.date_time) && (
        <div className="ride-actions">
          <span style={{ color: '#e53e3e', fontStyle: 'italic', fontSize: '0.9rem' }}>
            Cannot cancel - less than 1 hour before departure
          </span>
        </div>
      )}
    </div>
  );

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="container">
          <h1 className="dashboard-title">Passenger Dashboard</h1>
          <div className="user-info">
            <span>Welcome, {user?.fullName}</span>
            <button className="btn btn-secondary" onClick={handleLogout}>
  Logout
</button>

          </div>
        </div>
      </header>

      <main className="container">
        {message && (
          <div className={messageType === 'error' ? 'error-message' : 'success-message'}>
            {message}
          </div>
        )}

        <nav className="nav-tabs">
          <button
            className={`nav-tab ${activeTab === 'all-rides' ? 'active' : ''}`}
            onClick={() => setActiveTab('all-rides')}
          >
            All Rides
          </button>
          <button
            className={`nav-tab ${activeTab === 'search-rides' ? 'active' : ''}`}
            onClick={() => setActiveTab('search-rides')}
          >
            Search Rides
          </button>
          <button
            className={`nav-tab ${activeTab === 'my-bookings' ? 'active' : ''}`}
            onClick={() => setActiveTab('my-bookings')}
          >
            My Bookings
          </button>
        </nav>

        {activeTab === 'all-rides' && (
          <section className="card">
            <h3>Available Rides</h3>
            {loading ? (
              <p>Loading rides...</p>
            ) : filteredRides.length === 0 ? (
              <div className="empty-state">
                <h3>No rides available</h3>
                <p>Check back later for new rides.</p>
              </div>
            ) : (
              filteredRides.map(ride => renderRideCard(ride, true))
            )}
          </section>
        )}

        {activeTab === 'search-rides' && (
          <section className="card">
            <h3>Search Rides by Destination</h3>
            <div className="search-container">
              <input
                type="text"
                className="search-input"
                placeholder="Enter destination to search..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
            {loading ? (
              <p>Searching rides...</p>
            ) : filteredRides.length === 0 && searchTerm ? (
              <div className="empty-state">
                <h3>No rides found</h3>
                <p>No rides found for "{searchTerm}". Try a different destination.</p>
              </div>
            ) : (
              filteredRides.map(ride => renderRideCard(ride, true))
            )}
          </section>
        )}

        {activeTab === 'my-bookings' && (
          <section className="card">
            <h3>My Bookings</h3>
            {loading ? (
              <p>Loading your bookings...</p>
            ) : myBookings.length === 0 ? (
              <div className="empty-state">
                <h3>No bookings yet</h3>
                <p>You haven't booked any rides yet. Browse available rides to get started!</p>
              </div>
            ) : (
              myBookings.map(ride => renderRideCard(ride, false, true))
            )}
          </section>
        )}
      </main>
    </div>
  );
};

export default PassengerDashboard;