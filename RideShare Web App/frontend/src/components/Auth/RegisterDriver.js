import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const RegisterDriver = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    phoneNumber: '',
    email: '',
    age: '',
    password: '',
    confirmPassword: '',
    carModel: '',
    carColor: '',
    licenseNumber: ''
  });
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { register, error, clearError, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate(`/dashboard/${user.userType}`);
    }
  }, [user, navigate]);

  useEffect(() => {
    clearError();
  }, [clearError]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear field error when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const errors = {};
    
    if (!formData.fullName.trim()) {
      errors.fullName = 'Full name is required';
    } else if (formData.fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters';
    }
    
    if (!formData.phoneNumber.trim()) {
      errors.phoneNumber = 'Phone number is required';
    } else if (formData.phoneNumber.trim().length < 10) {
      errors.phoneNumber = 'Phone number must be at least 10 characters';
    }
    
    if (!formData.email.trim()) {
      errors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = 'Please enter a valid email';
    }
    
    if (!formData.age) {
      errors.age = 'Age is required';
    } else if (parseInt(formData.age) < 18) {
      errors.age = 'Age must be at least 18';
    }
    
    if (!formData.password) {
      errors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }
    
    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    
    if (!formData.carModel.trim()) {
      errors.carModel = 'Car model is required';
    }
    
    if (!formData.carColor.trim()) {
      errors.carColor = 'Car color is required';
    }
    
    if (!formData.licenseNumber.trim()) {
      errors.licenseNumber = 'License number is required';
    } else if (formData.licenseNumber.trim().length < 5) {
      errors.licenseNumber = 'License number must be at least 5 characters';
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
    
    setIsSubmitting(true);
    setFormErrors({});
    
    const { confirmPassword, ...registerData } = formData;
    const result = await register(registerData, 'driver');
    
    if (result.success) {
      navigate('/dashboard/driver');
    }
    
    setIsSubmitting(false);
  };

  return (
    <div className="auth-container">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Register as Driver</h2>
        
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <div className="form-section">
          <h3 style={{ marginBottom: '20px', color: '#4a5568' }}>Personal Information</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="fullName">Full Name:</label>
              <input
                type="text"
                id="fullName"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                required
              />
              {formErrors.fullName && (
                <div className="error-message">{formErrors.fullName}</div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="phoneNumber">Phone Number:</label>
              <input
                type="tel"
                id="phoneNumber"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleChange}
                required
              />
              {formErrors.phoneNumber && (
                <div className="error-message">{formErrors.phoneNumber}</div>
              )}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="email">Email:</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
              />
              {formErrors.email && (
                <div className="error-message">{formErrors.email}</div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="age">Age:</label>
              <input
                type="number"
                id="age"
                name="age"
                value={formData.age}
                onChange={handleChange}
                min="18"
                required
              />
              {formErrors.age && (
                <div className="error-message">{formErrors.age}</div>
              )}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="password">Password:</label>
              <input
                type="password"
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                required
              />
              {formErrors.password && (
                <div className="error-message">{formErrors.password}</div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm Password:</label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />
              {formErrors.confirmPassword && (
                <div className="error-message">{formErrors.confirmPassword}</div>
              )}
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3 style={{ marginBottom: '20px', color: '#4a5568' }}>Vehicle Information</h3>
          
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="carModel">Car Model:</label>
              <input
                type="text"
                id="carModel"
                name="carModel"
                value={formData.carModel}
                onChange={handleChange}
                placeholder="e.g., Toyota Camry"
                required
              />
              {formErrors.carModel && (
                <div className="error-message">{formErrors.carModel}</div>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="carColor">Car Color:</label>
              <input
                type="text"
                id="carColor"
                name="carColor"
                value={formData.carColor}
                onChange={handleChange}
                placeholder="e.g., White"
                required
              />
              {formErrors.carColor && (
                <div className="error-message">{formErrors.carColor}</div>
              )}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="licenseNumber">License Number:</label>
            <input
              type="text"
              id="licenseNumber"
              name="licenseNumber"
              value={formData.licenseNumber}
              onChange={handleChange}
              placeholder="e.g., ABC123"
              required
            />
            {formErrors.licenseNumber && (
              <div className="error-message">{formErrors.licenseNumber}</div>
            )}
          </div>
        </div>

        <button 
          type="submit" 
          className="btn btn-primary"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Registering...' : 'Register'}
        </button>

        <div className="auth-links">
          <p>Already have an account?</p>
          <Link to="/login">Sign In</Link>
          {' | '}
          <Link to="/register/passenger">Register as Passenger</Link>
        </div>
      </form>
    </div>
  );
};

export default RegisterDriver;