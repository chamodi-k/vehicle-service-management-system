const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/auth');

// All routes here require token authentication
router.use(auth);

// @route   GET /api/customer/vehicles
// @desc    Get customer's vehicles
router.get('/vehicles', async (req, res) => {
  let connection;
  try {
    connection = await db.getConnection();
    const result = await connection.execute(
      `SELECT vehicle_id, customer_id, vehicle_number, brand, model, year, mileage 
       FROM VEHICLES 
       WHERE customer_id = :customer_id 
       ORDER BY created_at DESC`,
      { customer_id: req.user.id }
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch vehicles error:', err.message);
    res.status(500).json({ message: 'Failed to retrieve vehicles' });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) {}
    }
  }
});

// @route   POST /api/customer/vehicles
// @desc    Add a vehicle for customer
router.post('/vehicles', async (req, res) => {
  const { vehicle_number, brand, model, year, mileage } = req.body;

  if (!vehicle_number || !brand || !model || !year || !mileage) {
    return res.status(400).json({ message: 'All vehicle fields are required' });
  }

  let connection;
  try {
    connection = await db.getConnection();
    await connection.execute(
      `INSERT INTO VEHICLES (customer_id, vehicle_number, brand, model, year, mileage)
       VALUES (:customer_id, :vehicle_number, :brand, :model, :year, :mileage)`,
      {
        customer_id: req.user.id,
        vehicle_number,
        brand,
        model,
        year: parseInt(year),
        mileage: parseInt(mileage)
      }
    );
    res.status(201).json({ message: 'Vehicle added successfully' });
  } catch (err) {
    console.error('Add vehicle error:', err.message);
    if (err.message.includes('unique constraint') || err.message.includes('UNIQUE')) {
      return res.status(400).json({ message: 'Vehicle number already exists in system' });
    }
    res.status(500).json({ message: 'Failed to add vehicle' });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) {}
    }
  }
});

// @route   POST /api/customer/bookings
// @desc    Create a service booking using PL/SQL Procedure
router.post('/bookings', async (req, res) => {
  const { vehicle_id, service_type, booking_date, booking_time } = req.body;

  if (!vehicle_id || !service_type || !booking_date || !booking_time) {
    return res.status(400).json({ message: 'All booking fields are required' });
  }

  let connection;
  try {
    connection = await db.getConnection();
    
    const sql = `
      BEGIN
        sp_create_booking(
          p_customer_id => :customer_id,
          p_vehicle_id => :vehicle_id,
          p_service_type => :service_type,
          p_booking_date => TO_DATE(:booking_date, 'YYYY-MM-DD'),
          p_booking_time => :booking_time,
          p_booking_id => :booking_id
        );
      END;
    `;

    const result = await connection.execute(sql, {
      customer_id: req.user.id,
      vehicle_id: parseInt(vehicle_id),
      service_type,
      booking_date,
      booking_time,
      booking_id: { type: db.oracledb.NUMBER, dir: db.oracledb.BIND_OUT }
    });

    res.status(201).json({ 
      message: 'Booking created successfully', 
      booking_id: result.outBinds.booking_id 
    });
  } catch (err) {
    console.error('Create booking error:', err.message);
    if (err.message.includes('ORA-20005')) {
      return res.status(403).json({ message: 'This vehicle does not belong to your account' });
    }
    res.status(500).json({ message: 'Failed to complete booking check' });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) {}
    }
  }
});

// @route   GET /api/customer/bookings
// @desc    Get customer's service bookings
router.get('/bookings', async (req, res) => {
  let connection;
  try {
    connection = await db.getConnection();
    const result = await connection.execute(
      `SELECT b.booking_id, b.service_type, TO_CHAR(b.booking_date, 'YYYY-MM-DD') as booking_date, 
              b.booking_time, b.status, TO_CHAR(b.created_at, 'YYYY-MM-DD HH24:MI:SS') as created_at,
              v.vehicle_number, v.brand, v.model
       FROM BOOKINGS b
       JOIN VEHICLES v ON b.vehicle_id = v.vehicle_id
       WHERE b.customer_id = :customer_id
       ORDER BY b.created_at DESC`,
      { customer_id: req.user.id }
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch bookings error:', err.message);
    res.status(500).json({ message: 'Failed to retrieve bookings' });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) {}
    }
  }
});

// @route   GET /api/customer/history
// @desc    Get customer's completed service records and invoices
router.get('/history', async (req, res) => {
  let connection;
  try {
    connection = await db.getConnection();
    const result = await connection.execute(
      `SELECT sr.record_id, TO_CHAR(sr.service_date, 'YYYY-MM-DD') as service_date, 
              sr.notes, sr.status as service_status, sr.service_charge,
              b.service_type,
              v.vehicle_number, v.brand, v.model,
              i.invoice_id, i.parts_charge, i.total_amount, i.payment_status,
              m.name as mechanic_name
       FROM SERVICE_RECORDS sr
       JOIN BOOKINGS b ON sr.booking_id = b.booking_id
       JOIN VEHICLES v ON sr.vehicle_id = v.vehicle_id
       LEFT JOIN INVOICES i ON sr.record_id = i.record_id
       JOIN MECHANICS m ON sr.mechanic_id = m.mechanic_id
       WHERE b.customer_id = :customer_id
       ORDER BY sr.service_date DESC`,
      { customer_id: req.user.id }
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch history error:', err.message);
    res.status(500).json({ message: 'Failed to retrieve service history' });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) {}
    }
  }
});

// @route   GET /api/customer/history/:record_id/parts
// @desc    Get spare parts used during a specific service record
router.get('/history/:record_id/parts', async (req, res) => {
  let connection;
  try {
    connection = await db.getConnection();
    const result = await connection.execute(
      `SELECT pu.quantity, pu.price_at_usage, p.name as part_name
       FROM SERVICE_PARTS_USAGE pu
       JOIN SPARE_PARTS p ON pu.part_id = p.part_id
       WHERE pu.record_id = :record_id`,
      { record_id: parseInt(req.params.record_id) }
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch history parts error:', err.message);
    res.status(500).json({ message: 'Failed to retrieve parts list' });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) {}
    }
  }
});

// @route   POST /api/customer/pay
// @desc    Process customer payment via PL/SQL Procedure
router.post('/pay', async (req, res) => {
  const { invoice_id, payment_method, amount } = req.body;

  if (!invoice_id || !payment_method || !amount) {
    return res.status(400).json({ message: 'All payment fields are required' });
  }

  let connection;
  try {
    connection = await db.getConnection();
    
    const sql = `
      BEGIN
        sp_process_payment(
          p_invoice_id => :invoice_id,
          p_payment_method => :payment_method,
          p_amount => :amount,
          p_payment_id => :payment_id
        );
      END;
    `;

    const result = await connection.execute(sql, {
      invoice_id: parseInt(invoice_id),
      payment_method,
      amount: parseFloat(amount),
      payment_id: { type: db.oracledb.NUMBER, dir: db.oracledb.BIND_OUT }
    });

    res.json({ 
      message: 'Payment completed successfully', 
      payment_id: result.outBinds.payment_id 
    });
  } catch (err) {
    console.error('Payment error:', err.message);
    if (err.message.includes('ORA-20013')) {
      return res.status(400).json({ message: 'This invoice is already paid' });
    }
    if (err.message.includes('ORA-20014')) {
      return res.status(400).json({ message: err.message.split('\n')[0].replace(/ORA-20014: /, '') });
    }
    res.status(500).json({ message: 'Failed to process payment transaction' });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) {}
    }
  }
});

module.exports = router;
