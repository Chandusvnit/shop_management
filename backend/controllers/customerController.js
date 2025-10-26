import pool from '../db/connection.js';

export const getAllCustomers = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM customers ORDER BY id DESC');
    res.json(rows);
  } catch (err) {
    next(err);
  }
};

export const getCustomerById = async (req, res, next) => {
  try {
    const id = req.params.id;
    const [rows] = await pool.query('SELECT * FROM customers WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Customer not found' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
};

export const addCustomer = async (req, res, next) => {
  try {
    const { name, phone, email, address } = req.body;
    if (!name) return res.status(400).json({ message: 'name is required' });

    const [result] = await pool.query(
      'INSERT INTO customers (name, phone, email, address, created_at) VALUES (?, ?, ?, ?, NOW())',
      [name, phone || null, email || null, address || null]
    );

    const [rows] = await pool.query('SELECT * FROM customers WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
};

export const updateCustomer = async (req, res, next) => {
  try {
    const id = req.params.id;
    const { name, phone, email, address } = req.body;

    await pool.query(
      'UPDATE customers SET name = ?, phone = ?, email = ?, address = ? WHERE id = ?',
      [name, phone, email, address, id]
    );

    const [rows] = await pool.query('SELECT * FROM customers WHERE id = ?', [id]);
    res.json(rows[0] || {});
  } catch (err) {
    next(err);
  }
};

export const deleteCustomer = async (req, res, next) => {
  try {
    const id = req.params.id;
    await pool.query('DELETE FROM customers WHERE id = ?', [id]);
    res.json({ message: 'Customer deleted' });
  } catch (err) {
    next(err);
  }
};