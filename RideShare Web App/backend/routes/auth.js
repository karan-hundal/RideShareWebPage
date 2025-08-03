const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');

const router = express.Router();

// Validation rules
const passengerValidation = [
  body('fullName').trim().isLength({ min: 2 }).withMessage('Full name must be at least 2 characters'),
  body('phoneNumber').trim().isLength({ min: 10 }).withMessage('Phone number must be at least 10 characters'),
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('age').isInt({ min: 18 }).withMessage('Age must be at least 18'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
];

const driverValidation = [
  ...passengerValidation,
  body('carModel').trim().isLength({ min: 2 }).withMessage('Car model is required'),
  body('carColor').trim().isLength({ min: 2 }).withMessage('Car color is required'),
  body('licenseNumber').trim().isLength({ min: 5 }).withMessage('License number is required')
];

// Generate JWT token
const generateToken = (user, userType) => {
  return jwt.sign(
    { id: user.id, email: user.email, userType },
    process.env.JWT_SECRET,
    { expiresIn: '24h' }
  );
};

// Register Passenger
router.post('/register/passenger', passengerValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { fullName, phoneNumber, email, age, password } = req.body;

    // Check if user already exists
    const [existingUser] = await db.execute(
      'SELECT id FROM passengers WHERE email = ? OR phone_number = ?',
      [email, phoneNumber]
    );

    if (existingUser.length > 0) {
      return res.status(400).json({ message: 'User already exists with this email or phone number' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Insert new passenger
    const [result] = await db.execute(
      'INSERT INTO passengers (full_name, phone_number, email, age, password) VALUES (?, ?, ?, ?, ?)',
      [fullName, phoneNumber, email, age, hashedPassword]
    );

    const user = { id: result.insertId, email, fullName };
    const token = generateToken(user, 'passenger');

    res.status(201).json({
      message: 'Passenger registered successfully',
      token,
      user: { ...user, userType: 'passenger' }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

// Register Driver
router.post('/register/driver', driverValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { fullName, phoneNumber, email, age, password, carModel, carColor, licenseNumber } = req.body;

    // Check if user already exists
    const [existingUser] = await db.execute(
      'SELECT id FROM drivers WHERE email = ? OR phone_number = ? OR license_number = ?',
      [email, phoneNumber, licenseNumber]
    );

    if (existingUser.length > 0) {
      return res.status(400).json({ message: 'User already exists with this email, phone number, or license number' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Insert new driver
    const [result] = await db.execute(
      'INSERT INTO drivers (full_name, phone_number, email, age, password, car_model, car_color, license_number) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [fullName, phoneNumber, email, age, hashedPassword, carModel, carColor, licenseNumber]
    );

    const user = { id: result.insertId, email, fullName, carModel, carColor, licenseNumber };
    const token = generateToken(user, 'driver');

    res.status(201).json({
      message: 'Driver registered successfully',
      token,
      user: { ...user, userType: 'driver' }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

// Login
router.post('/login', [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').notEmpty().withMessage('Password is required'),
  body('userType').isIn(['passenger', 'driver']).withMessage('User type must be passenger or driver')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password, userType } = req.body;
    const table = userType === 'passenger' ? 'passengers' : 'drivers';

    // Find user
    const [users] = await db.execute(`SELECT * FROM ${table} WHERE email = ?`, [email]);

    if (users.length === 0) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const user = users[0];

    // Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Generate token
    const token = generateToken(user, userType);

    // Prepare user data (excluding password)
    const userData = {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      phoneNumber: user.phone_number,
      age: user.age,
      userType
    };

    if (userType === 'driver') {
      userData.carModel = user.car_model;
      userData.carColor = user.car_color;
      userData.licenseNumber = user.license_number;
    }

    res.json({
      message: 'Login successful',
      token,
      user: userData
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
});

module.exports = router;