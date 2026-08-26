const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const db = require('./config/db');

// Load environment variables
dotenv.config();

const app = express();

// Enable Cross-Origin Resource Sharing (CORS) for React frontend access
app.use(cors());

// Parse incoming request JSON payloads
app.use(express.json());

// Register API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/customer', require('./routes/customer'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/mechanic', require('./routes/mechanic'));

// Root test route
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Vehicle Service API is running' });
});

// Port configuration
const PORT = process.env.PORT || 5000;

// Initialize Database connection pool and start the Express server
async function startServer() {
  // Initialize the database pool
  await db.initialize();

  // Start listening
  app.listen(PORT, () => {
    console.log(`Server started on port ${PORT}`);
  });
}

startServer();

// Graceful shutdown handling
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received. Shutting down gracefully...');
  try {
    const oracledb = require('oracledb');
    const pool = oracledb.getPool();
    if (pool) {
      await pool.close(10);
      console.log('Oracle DB Pool closed.');
    }
  } catch (err) {
    console.error('Error closing DB pool on shutdown:', err.message);
  }
  process.exit(0);
});
