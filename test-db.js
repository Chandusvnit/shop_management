import pool from './backend/db/connection.js';

(async () => {
  try {
    const [rows] = await pool.query('SELECT 1 AS ok');
    console.log('DB connection OK:', rows);
  } catch (err) {
    console.error('DB test failed:', err);
  } finally {
    await pool.end();
  }
})();