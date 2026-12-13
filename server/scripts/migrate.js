const fs = require('fs/promises');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

async function migrate() {
  let pool;
  let client;
  try {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL is missing. Set it in server/.env or the environment.');
    }

    pool = require('../config/db').pool;
    client = await pool.connect();
    const schema = await fs.readFile(
      path.resolve(__dirname, '../migrations/001_initial_schema.sql'),
      'utf8'
    );
    const { rows } = await client.query(
      'SELECT current_database() AS db_name, current_schema() AS schema_name'
    );
    console.log(`Applying schema to database "${rows[0].db_name}", schema "${rows[0].schema_name}".`);
    await client.query('BEGIN');
    try {
      await client.query(schema);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    }

    const { rows: schemaRows } = await client.query(
      `SELECT to_regclass('users') AS users,
              to_regclass('game_history') AS game_history,
              to_regclass('game_players') AS game_players`
    );
    if (Object.values(schemaRows[0]).some((table) => table === null)) {
      throw new Error('One or more application tables are not visible in the current schema.');
    }
    console.log('Database schema setup completed.');
  } catch (error) {
    console.error('Database schema setup failed:', error.message);
    process.exitCode = 1;
  } finally {
    if (client) client.release();
    if (pool) await pool.end();
  }
}

migrate();
