const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/auth');

// Middleware to ensure the user is a Mechanic
router.use(auth);
router.use((req, res, next) => {
  if (req.user.role !== 'mechanic') {
    return res.status(403).json({ message: 'Access denied: Mechanic permission required' });
  }
  next();
});

// @route   GET /api/mechanic/services
// @desc    Get all active service records assigned to this mechanic
router.get('/services', async (req, res) => {
  let connection;
  try {
    connection = await db.getConnection();
    const result = await connection.execute(
      `SELECT sr.record_id, TO_CHAR(sr.service_date, 'YYYY-MM-DD') as service_date, 
              sr.status, sr.service_charge, b.service_type, b.booking_time, 
              c.name as customer_name, c.phone as customer_phone, 
              v.vehicle_number, v.brand, v.model
       FROM SERVICE_RECORDS sr
       JOIN BOOKINGS b ON sr.booking_id = b.booking_id
       JOIN CUSTOMERS c ON b.customer_id = c.customer_id
       JOIN VEHICLES v ON sr.vehicle_id = v.vehicle_id
       WHERE sr.mechanic_id = :mechanic_id AND sr.status = 'In Progress'
       ORDER BY sr.service_date ASC`,
      { mechanic_id: req.user.id }
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch mechanic active services error:', err.message);
    res.status(500).json({ message: 'Failed to retrieve active service tasks' });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) {}
    }
  }
});

// @route   GET /api/mechanic/services/:record_id/parts
// @desc    Get list of parts already used for an active service record
router.get('/services/:record_id/parts', async (req, res) => {
  let connection;
  try {
    connection = await db.getConnection();
    const result = await connection.execute(
      `SELECT pu.usage_id, pu.quantity, pu.price_at_usage, p.name as part_name
       FROM SERVICE_PARTS_USAGE pu
       JOIN SPARE_PARTS p ON pu.part_id = p.part_id
       WHERE pu.record_id = :record_id`,
      { record_id: parseInt(req.params.record_id) }
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch service record parts list error:', err.message);
    res.status(500).json({ message: 'Failed to retrieve service parts list' });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) {}
    }
  }
});

// @route   POST /api/mechanic/add-part
// @desc    Record part usage (inserts to usage table, triggers stock decrement & auto price)
router.post('/add-part', async (req, res) => {
  const { record_id, part_id, quantity } = req.body;

  if (!record_id || !part_id || !quantity) {
    return res.status(400).json({ message: 'Record ID, Part ID, and Quantity are required' });
  }

  let connection;
  try {
    connection = await db.getConnection();
    
    // Insert into SERVICE_PARTS_USAGE.
    // Price at usage is populated and stock decremented automatically by PL/SQL trigger.
    await connection.execute(
      `INSERT INTO SERVICE_PARTS_USAGE (record_id, part_id, quantity, price_at_usage)
       VALUES (:record_id, :part_id, :quantity, 0)`,
      {
        record_id: parseInt(record_id),
        part_id: parseInt(part_id),
        quantity: parseInt(quantity)
      }
    );

    res.status(201).json({ message: 'Part recorded and stock updated successfully' });
  } catch (err) {
    console.error('Add part to service error:', err.message);
    if (err.message.includes('ORA-20001')) {
      // Stock limit error raised by PL/SQL trigger
      return res.status(400).json({ message: err.message.split('\n')[0].replace(/ORA-20001: /, '') });
    }
    res.status(500).json({ message: 'Database transaction failed: unable to record part usage' });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) {}
    }
  }
});

// @route   POST /api/mechanic/complete
// @desc    Mark service record completed (calls PL/SQL procedure, triggers invoice gen)
router.post('/complete', async (req, res) => {
  const { record_id, notes } = req.body;

  if (!record_id || !notes) {
    return res.status(400).json({ message: 'Record ID and completion notes are required' });
  }

  let connection;
  try {
    connection = await db.getConnection();

    const sql = `
      BEGIN
        sp_complete_service(
          p_record_id => :record_id,
          p_notes => :notes
        );
      END;
    `;

    await connection.execute(sql, {
      record_id: parseInt(record_id),
      notes
    });

    res.json({ message: 'Service marked as completed and invoice generated' });
  } catch (err) {
    console.error('Complete service record error:', err.message);
    if (err.message.includes('ORA-20011')) {
      return res.status(400).json({ message: 'Service is already marked as completed' });
    }
    res.status(500).json({ message: 'Database transaction failed during service completion' });
  } finally {
    if (connection) {
      try { await connection.close(); } catch (e) {}
    }
  }
});

module.exports = router;
