const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/auth');

// Middleware to ensure the user is an Admin
router.use(auth);
router.use((req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied: Admin permission required' });
  }
  next();
});

// @route   GET /api/admin/bookings
// @desc    Get all bookings with customer and vehicle details
router.get('/bookings', async (req, res) => {
  let connection;
  try {
    connection = await db.getConnection();
    const result = await connection.execute(
      `SELECT b.booking_id, b.service_type, TO_CHAR(b.booking_date, 'YYYY-MM-DD') as booking_date, 
              b.booking_time, b.status, c.name as customer_name, c.phone as customer_phone, 
              v.vehicle_number, v.brand, v.model
       FROM BOOKINGS b 
       JOIN CUSTOMERS c ON b.customer_id = c.customer_id 
       JOIN VEHICLES v ON b.vehicle_id = v.vehicle_id 
       ORDER BY b.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch all bookings error:', err.message);
    res.status(500).json({ message: 'Failed to retrieve bookings list' });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) {}
    }
  }
});

// @route   GET /api/admin/mechanics
// @desc    Get list of mechanics
router.get('/mechanics', async (req, res) => {
  let connection;
  try {
    connection = await db.getConnection();
    const result = await connection.execute(
      `SELECT mechanic_id, name, phone, specialty, status FROM MECHANICS ORDER BY name ASC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch mechanics error:', err.message);
    res.status(500).json({ message: 'Failed to retrieve mechanics list' });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) {}
    }
  }
});

// @route   POST /api/admin/assign
// @desc    Assign a mechanic & confirm booking (calls PL/SQL procedure)
router.post('/assign', async (req, res) => {
  const { booking_id, mechanic_id, service_charge } = req.body;

  if (!booking_id || !mechanic_id || service_charge === undefined) {
    return res.status(400).json({ message: 'All assignment fields are required' });
  }

  let connection;
  try {
    connection = await db.getConnection();

    const sql = `
      BEGIN
        sp_assign_mechanic(
          p_booking_id => :booking_id,
          p_mechanic_id => :mechanic_id,
          p_service_charge => :service_charge,
          p_record_id => :record_id
        );
      END;
    `;

    const result = await connection.execute(sql, {
      booking_id: parseInt(booking_id),
      mechanic_id: parseInt(mechanic_id),
      service_charge: parseFloat(service_charge),
      record_id: { type: db.oracledb.NUMBER, dir: db.oracledb.BIND_OUT }
    });

    res.status(200).json({ 
      message: 'Booking confirmed and mechanic assigned', 
      record_id: result.outBinds.record_id 
    });
  } catch (err) {
    console.error('Assign mechanic error:', err.message);
    if (err.message.includes('ORA-20007')) {
      return res.status(400).json({ message: 'Cannot assign mechanic to a cancelled booking' });
    }
    if (err.message.includes('ORA-20009')) {
      return res.status(400).json({ message: 'Selected mechanic is currently busy' });
    }
    res.status(500).json({ message: 'Transaction failed during mechanic assignment' });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) {}
    }
  }
});

// @route   GET /api/admin/parts
// @desc    Get spare parts list
router.get('/parts', async (req, res) => {
  let connection;
  try {
    connection = await db.getConnection();
    const result = await connection.execute(
      `SELECT part_id, name, stock_quantity, cost_price, selling_price FROM SPARE_PARTS ORDER BY name ASC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch parts error:', err.message);
    res.status(500).json({ message: 'Failed to retrieve inventory list' });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) {}
    }
  }
});

// @route   POST /api/admin/parts
// @desc    Add or edit spare parts
router.post('/parts', async (req, res) => {
  const { part_id, name, stock_quantity, cost_price, selling_price } = req.body;

  if (!name || stock_quantity === undefined || cost_price === undefined || selling_price === undefined) {
    return res.status(400).json({ message: 'All part fields are required' });
  }

  let connection;
  try {
    connection = await db.getConnection();

    if (part_id) {
      // Update part
      await connection.execute(
        `UPDATE SPARE_PARTS 
         SET name = :name, stock_quantity = :stock_quantity, 
             cost_price = :cost_price, selling_price = :selling_price 
         WHERE part_id = :part_id`,
        {
          part_id: parseInt(part_id),
          name,
          stock_quantity: parseInt(stock_quantity),
          cost_price: parseFloat(cost_price),
          selling_price: parseFloat(selling_price)
        }
      );
      res.json({ message: 'Part updated successfully' });
    } else {
      // Create new part
      await connection.execute(
        `INSERT INTO SPARE_PARTS (name, stock_quantity, cost_price, selling_price)
         VALUES (:name, :stock_quantity, :cost_price, :selling_price)`,
        {
          name,
          stock_quantity: parseInt(stock_quantity),
          cost_price: parseFloat(cost_price),
          selling_price: parseFloat(selling_price)
        }
      );
      res.status(201).json({ message: 'Part added successfully' });
    }
  } catch (err) {
    console.error('Stock write error:', err.message);
    if (err.message.includes('unique constraint') || err.message.includes('UNIQUE')) {
      return res.status(400).json({ message: 'Part name must be unique' });
    }
    if (err.message.includes('ORA-02290')) { // Check constraint on prices
      return res.status(400).json({ message: 'Selling price must be greater than or equal to Cost price' });
    }
    res.status(500).json({ message: 'Failed to update spare parts inventory' });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) {}
    }
  }
});

// @route   GET /api/admin/invoices
// @desc    Get all service invoices
router.get('/invoices', async (req, res) => {
  let connection;
  try {
    connection = await db.getConnection();
    const result = await connection.execute(
      `SELECT i.invoice_id, i.service_charge, i.parts_charge, i.total_amount, i.payment_status, 
              TO_CHAR(i.created_at, 'YYYY-MM-DD HH24:MI') as created_at, 
              c.name as customer_name, v.vehicle_number, b.service_type
       FROM INVOICES i 
       JOIN SERVICE_RECORDS sr ON i.record_id = sr.record_id 
       JOIN BOOKINGS b ON sr.booking_id = b.booking_id 
       JOIN CUSTOMERS c ON b.customer_id = c.customer_id 
       JOIN VEHICLES v ON sr.vehicle_id = v.vehicle_id 
       ORDER BY i.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch all invoices error:', err.message);
    res.status(500).json({ message: 'Failed to retrieve invoices list' });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) {}
    }
  }
});

module.exports = router;
