const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// @route   POST /api/auth/register
// @desc    Register a new customer (calls PL/SQL procedure)
router.post('/register', async (req, res) => {
  const { name, phone, email, password } = req.body;

  if (!name || !phone || !email || !password) {
    return res.status(400).json({ message: 'Please enter all fields' });
  }

  let connection;
  try {
    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    connection = await db.getConnection();

    const sql = `
      BEGIN
        sp_register_customer(
          p_name => :name,
          p_phone => :phone,
          p_email => :email,
          p_password => :password,
          p_customer_id => :customer_id
        );
      END;
    `;

    const result = await connection.execute(sql, {
      name,
      phone,
      email,
      password: hashedPassword,
      customer_id: { type: db.oracledb.NUMBER, dir: db.oracledb.BIND_OUT }
    });

    const customerId = result.outBinds.customer_id;

    // Generate JWT
    const payload = {
      user: {
        id: customerId,
        role: 'customer',
        name: name
      }
    };

    jwt.sign(
      payload,
      process.env.JWT_SECRET || 'supersecretkeyforvehiclemanagement',
      { expiresIn: '24h' },
      (err, token) => {
        if (err) throw err;
        res.json({
          token,
          user: payload.user
        });
      }
    );
  } catch (err) {
    console.error('Registration error:', err.message);
    // Custom error messages from PL/SQL triggers/procedures
    if (err.message.includes('ORA-20002')) {
      return res.status(400).json({ message: 'Email address already registered' });
    }
    if (err.message.includes('ORA-20003')) {
      return res.status(400).json({ message: 'Phone number already registered' });
    }
    res.status(500).json({ message: 'Server error, database transaction failed' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error('Error closing connection:', closeErr);
      }
    }
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate customer, admin, or mechanic
router.post('/login', async (req, res) => {
  const { email, phone, password, role } = req.body;

  let connection;
  try {
    connection = await db.getConnection();

    // 1. ADMIN LOGIN
    if (role === 'admin') {
      if (email === 'admin@system.com' && password === 'admin123') {
        const payload = {
          user: {
            id: 0,
            role: 'admin',
            name: 'System Admin'
          }
        };
        const token = jwt.sign(payload, process.env.JWT_SECRET || 'supersecretkeyforvehiclemanagement', { expiresIn: '24h' });
        return res.json({ token, user: payload.user });
      } else {
        return res.status(400).json({ message: 'Invalid Admin Credentials' });
      }
    }

    // 2. MECHANIC LOGIN
    if (role === 'mechanic') {
      // Mechanics log in using their phone number as identity
      const result = await connection.execute(
        `SELECT mechanic_id, name FROM MECHANICS WHERE phone = :phone`,
        { phone }
      );

      if (result.rows.length === 0) {
        return res.status(400).json({ message: 'Mechanic phone number not registered' });
      }

      const mechanic = result.rows[0];
      const payload = {
        user: {
          id: mechanic.MECHANIC_ID,
          role: 'mechanic',
          name: mechanic.NAME
        }
      };

      const token = jwt.sign(payload, process.env.JWT_SECRET || 'supersecretkeyforvehiclemanagement', { expiresIn: '24h' });
      return res.json({ token, user: payload.user });
    }

    // 3. CUSTOMER LOGIN (Default)
    if (!email || !password) {
      return res.status(400).json({ message: 'Please enter email and password' });
    }

    const result = await connection.execute(
      `SELECT customer_id, name, email, password FROM CUSTOMERS WHERE email = :email`,
      { email }
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid Email Credentials' });
    }

    const customer = result.rows[0];

    // Compare passwords
    const isMatch = await bcrypt.compare(password, customer.PASSWORD);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid Password Credentials' });
    }

    const payload = {
      user: {
        id: customer.CUSTOMER_ID,
        role: 'customer',
        name: customer.NAME
      }
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET || 'supersecretkeyforvehiclemanagement', { expiresIn: '24h' });
    res.json({ token, user: payload.user });

  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ message: 'Server error, connection failed' });
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (closeErr) {
        console.error('Error closing connection:', closeErr);
      }
    }
  }
});

module.exports = router;
