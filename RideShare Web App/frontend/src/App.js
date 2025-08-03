import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Login from './components/Auth/Login';
import RegisterPassenger from './components/Auth/RegisterPassenger';
import RegisterDriver from './components/Auth/RegisterDriver';
import PassengerDashboard from './components/Dashboard/PassengerDashboard';
import DriverDashboard from './components/Dashboard/DriverDashboard';
import './App.css';

function PrivateRoute({ children, userType }) {
  const { user, loading } = useAuth();
  
  if (loading) return <div className="loading">Loading...</div>;
  
  if (!user) return <Navigate to="/login" />;
  
  if (userType && user.userType !== userType) {
    return <Navigate to="/login" />;
  }
  
  return children;
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register/passenger" element={<RegisterPassenger />} />
            <Route path="/register/driver" element={<RegisterDriver />} />
            <Route path="/dashboard/passenger" element={
              <PrivateRoute userType="passenger">
                <PassengerDashboard />
              </PrivateRoute>
            } />
            <Route path="/dashboard/driver" element={
              <PrivateRoute userType="driver">
                <DriverDashboard />
              </PrivateRoute>
            } />
            <Route path="/" element={<Navigate to="/login" />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;