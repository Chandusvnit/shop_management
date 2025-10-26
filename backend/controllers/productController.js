// controllers/productController.js
import pool from '../db/connection.js';

export const getAllProducts = async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM products ORDER BY id DESC');
    res.json(rows);
  } catch (err) {
    next(err);
  }
};

export const getProductById = async (req, res, next) => {
  try {
    const id = req.params.id;
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Product not found' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
};

export const addProduct = async (req, res, next) => {
  try {
    const { name, category, price, quantity_in_stock, unit } = req.body;
    if (!name) return res.status(400).json({ message: 'name is required' });

    const [result] = await pool.query(
      'INSERT INTO products (name, category, price, quantity_in_stock, unit, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
      [name, category || null, price || 0, quantity_in_stock || 0, unit || 'pcs']
    );

    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const id = req.params.id;
    const { name, category, price, quantity_in_stock, unit } = req.body;

    await pool.query(
      'UPDATE products SET name = ?, category = ?, price = ?, quantity_in_stock = ?, unit = ? WHERE id = ?',
      [name, category, price, quantity_in_stock, unit, id]
    );

    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    res.json(rows[0] || {});
  } catch (err) {
    next(err);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const id = req.params.id;
    await pool.query('DELETE FROM products WHERE id = ?', [id]);
    res.json({ message: 'Product deleted' });
  } catch (err) {
    next(err);
  }
};

export const getStockLevels = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, quantity_in_stock, unit FROM products ORDER BY quantity_in_stock ASC'
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
};

export const getTopSelling = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.id, p.name, SUM(bi.quantity) as total_sold
       FROM bill_items bi
       JOIN products p ON p.id = bi.product_id
       GROUP BY bi.product_id
       ORDER BY total_sold DESC
       LIMIT 10`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
};
