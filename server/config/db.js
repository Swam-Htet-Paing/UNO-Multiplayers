const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
  max: 5,
  connectionTimeoutMillis: 10000,
});

const connectDB = async () => {
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is missing.');
    process.exit(1);
  }

  try {
    await pool.query('SELECT 1');
    console.log('Neon PostgreSQL connected.');
  } catch (error) {
    console.error(`Neon connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = { pool, connectDB };