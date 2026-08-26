const oracledb = require('oracledb');
require('dotenv').config();

// Configure oracledb globally to return results as objects instead of arrays
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
// Auto-commit SQL statements
oracledb.autoCommit = true;

let pool;

async function initialize() {
  try {
    pool = await oracledb.createPool({
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      connectString: process.env.DB_CONNECT_STRING,
      poolMin: 1,
      poolMax: 10,
      poolIncrement: 1,
      poolTimeout: 60
    });
    console.log('Oracle Database connection pool initialized successfully (Thin Mode).');
  } catch (err) {
    console.error('Oracle DB Connection Pool Initialization Failed!');
    console.error('Error Details:', err.message);
    console.log('Verify that your DB credentials in the backend/.env file are correct and Oracle is running.');
  }
}

async function getConnection() {
  if (!pool) {
    // If pool failed to initialize (e.g. Oracle is not running yet during development),
    // try to initialize it again so the app doesn't need a restart once DB is up.
    await initialize();
    if (!pool) {
      throw new Error('Database connection pool is not available.');
    }
  }
  return pool.getConnection();
}

module.exports = {
  initialize,
  getConnection,
  oracledb
};
