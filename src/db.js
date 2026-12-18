const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || 'umelets',
  user: process.env.DB_USER || 'umelets',
  password: process.env.DB_PASSWORD,
  connectionTimeoutMillis: 2500,
  statement_timeout: 2500,
});

async function init() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS print_orders (
      id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      client text NOT NULL,
      item text NOT NULL,
      copies integer NOT NULL CHECK (copies > 0),
      urgency text NOT NULL,
      ready_hours integer NOT NULL CHECK (ready_hours > 0),
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `);
}

module.exports = { pool, init };
