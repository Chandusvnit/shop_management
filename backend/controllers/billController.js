import pool from '../db/connection.js';

export const generateBill = async (req, res, next) => {
  let connection;
  try {
    connection = await pool.getConnection();

    const { customer_id, payment_mode, items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'No items provided' });
    }

    await connection.beginTransaction();

    // compute total_amount from items
    let total_amount = 0;
    for (const it of items) {
      total_amount += Number(it.quantity) * Number(it.price_at_sale);
    }

    const [billResult] = await connection.query(
      'INSERT INTO bills (customer_id, total_amount, date, payment_mode) VALUES (?, ?, NOW(), ?)',
      [customer_id || null, total_amount, payment_mode || 'cash']
    );

    const billId = billResult.insertId;

    // Insert bill_items and update product stock
    for (const it of items) {
      const { product_id, quantity, price_at_sale } = it;
      const subtotal = Number(quantity) * Number(price_at_sale);

      // validate stock (SELECT ... FOR UPDATE must run on the transaction connection)
      const [prodRows] = await connection.query(
        'SELECT quantity_in_stock FROM products WHERE id = ? FOR UPDATE',
        [product_id]
      );
      if (!prodRows.length) {
        throw { status: 400, message: `Product ${product_id} not found` };
      }
      const stock = Number(prodRows[0].quantity_in_stock);
      if (stock < Number(quantity)) {
        throw { status: 400, message: `Insufficient stock for product ${product_id}` };
      }

      await connection.query(
        'INSERT INTO bill_items (bill_id, product_id, quantity, price_at_sale, subtotal) VALUES (?, ?, ?, ?, ?)',
        [billId, product_id, quantity, price_at_sale, subtotal]
      );

      // Decrement stock
      await connection.query(
        'UPDATE products SET quantity_in_stock = quantity_in_stock - ? WHERE id = ?',
        [quantity, product_id]
      );
    }

    await connection.commit();

    // Return created bill with items
    const [billRows] = await pool.query('SELECT * FROM bills WHERE id = ?', [billId]);
    const [itemsRows] = await pool.query(
      'SELECT bi.*, p.name as product_name FROM bill_items bi JOIN products p ON p.id = bi.product_id WHERE bi.bill_id = ?',
      [billId]
    );

    res.status(201).json({ bill: billRows[0], items: itemsRows });
  } catch (err) {
    // Only attempt rollback if we have a connection (and a transaction may have started)
    if (connection) {
      try {
        await connection.rollback();
      } catch (rbErr) {
        console.error('Rollback error:', rbErr);
      }
    }
    next(err);
  } finally {
    if (connection) connection.release();
  }
};

export const getAllBills = async (req, res, next) => {
  try {
    const [bills] = await pool.query(
      `SELECT b.*, c.name as customer_name
       FROM bills b
       LEFT JOIN customers c ON c.id = b.customer_id
       ORDER BY b.id DESC`
    );
    res.json(bills);
  } catch (err) {
    next(err);
  }
};

export const getBillById = async (req, res, next) => {
  try {
    const id = req.params.id;
    const [bills] = await pool.query('SELECT * FROM bills WHERE id = ?', [id]);
    if (!bills.length) return res.status(404).json({ message: 'Bill not found' });

    const bill = bills[0];
    const [items] = await pool.query(
      'SELECT bi.*, p.name as product_name FROM bill_items bi JOIN products p ON p.id = bi.product_id WHERE bi.bill_id = ?',
      [id]
    );

    res.json({ bill, items });
  } catch (err) {
    next(err);
  }
};

export const getDailySales = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT DATE(date) as day, SUM(total_amount) as total_sales, COUNT(*) as bills_count
       FROM bills
       WHERE DATE(date) = CURDATE()
       GROUP BY DATE(date)`
    );
    res.json(rows[0] || { day: null, total_sales: 0, bills_count: 0 });
  } catch (err) {
    next(err);
  }
};

export const getMonthlySales = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT DATE_FORMAT(date, '%Y-%m') as month, SUM(total_amount) as total_sales, COUNT(*) as bills_count
       FROM bills
       WHERE DATE_FORMAT(date, '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m')
       GROUP BY DATE_FORMAT(date, '%Y-%m')`
    );
    res.json(rows[0] || { month: null, total_sales: 0, bills_count: 0 });
  } catch (err) {
    next(err);
  }
};