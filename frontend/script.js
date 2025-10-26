/* Minimal frontend script to call your backend API.
   Default API base is http://localhost:4000/api — change if needed.
*/
const API_BASE = window.API_BASE || 'http://localhost:4000/api';

async function fetchJSON(url, opts = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...opts
  });
  if (!res.ok) {
    const text = await res.text();
    let errMsg = text;
    try { errMsg = JSON.parse(text); } catch (e) {}
    throw new Error(typeof errMsg === 'object' ? (errMsg.message || JSON.stringify(errMsg)) : errMsg);
  }
  return res.status === 204 ? null : res.json();
}

/* Dashboard (index.html) */
async function initDashboard() {
  const dailyEl = document.getElementById('daily-sales');
  const topEl = document.getElementById('top-selling');

  try {
    const daily = await fetchJSON(`${API_BASE}/bills/summary/daily`);
    dailyEl.textContent = `Total: ${daily.total_sales || 0} — Bills: ${daily.bills_count || 0}`;

    const top = await fetchJSON(`${API_BASE}/products/top-selling`);
    topEl.innerHTML = '';
    if (!Array.isArray(top) || top.length === 0) {
      topEl.innerHTML = '<li>No sales yet</li>';
    } else {
      top.forEach(p => {
        const li = document.createElement('li');
        li.textContent = `${p.name} — Sold: ${p.total_sold || 0}`;
        topEl.appendChild(li);
      });
    }
  } catch (err) {
    console.error('Dashboard error', err);
    dailyEl.textContent = `Error: ${err.message}`;
    topEl.innerHTML = `<li>Error: ${err.message}</li>`;
  }
}

/* Products page */
async function initProducts() {
  const form = document.getElementById('add-product-form');
  const tableBody = document.querySelector('#products-table tbody');

  function showProductsError(msg) {
    tableBody.innerHTML = `<tr><td colspan="6" style="color:red">${msg}</td></tr>`;
  }

  async function loadProducts() {
    try {
      const rows = await fetchJSON(`${API_BASE}/products`);
      if (!Array.isArray(rows)) {
        showProductsError('Unexpected response from server');
        console.error('loadProducts: unexpected response', rows);
        return;
      }
      tableBody.innerHTML = '';
      if (rows.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="6">No products found</td></tr>';
        return;
      }
      rows.forEach(p => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${p.id}</td><td>${p.name}</td><td>${p.price}</td><td>${p.quantity_in_stock}</td><td>${p.unit}</td>
          <td>
            <button data-id="${p.id}" class="del">Delete</button>
          </td>`;
        tableBody.appendChild(tr);
      });
    } catch (err) {
      console.error('Error loading products:', err);
      showProductsError('Error loading products: ' + err.message);
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    // Convert numeric fields
    data.price = parseFloat(data.price) || 0;
    data.quantity_in_stock = parseFloat(data.quantity_in_stock) || 0;
    try {
      await fetchJSON(`${API_BASE}/products`, { method: 'POST', body: JSON.stringify(data) });
      form.reset();
      await loadProducts();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  });

  tableBody.addEventListener('click', async (e) => {
    if (e.target.classList.contains('del')) {
      const id = e.target.dataset.id;
      if (!confirm('Delete product #' + id + '?')) return;
      try {
        await fetchJSON(`${API_BASE}/products/${id}`, { method: 'DELETE' });
        await loadProducts();
      } catch (err) {
        alert('Error: ' + err.message);
      }
    }
  });

  await loadProducts();
}

/* Customers page */
async function initCustomers() {
  const form = document.getElementById('add-customer-form');
  const tableBody = document.querySelector('#customers-table tbody');

  async function loadCustomers() {
    const rows = await fetchJSON(`${API_BASE}/customers`);
    tableBody.innerHTML = '';
    rows.forEach(c => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${c.id}</td><td>${c.name}</td><td>${c.phone||''}</td><td>${c.email||''}</td>
        <td><button data-id="${c.id}" class="del">Delete</button></td>`;
      tableBody.appendChild(tr);
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      await fetchJSON(`${API_BASE}/customers`, { method: 'POST', body: JSON.stringify(data) });
      form.reset();
      loadCustomers();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  });

  tableBody.addEventListener('click', async (e) => {
    if (e.target.classList.contains('del')) {
      const id = e.target.dataset.id;
      if (!confirm('Delete customer #' + id + '?')) return;
      try {
        await fetchJSON(`${API_BASE}/customers/${id}`, { method: 'DELETE' });
        loadCustomers();
      } catch (err) {
        alert('Error: ' + err.message);
      }
    }
  });

  loadCustomers();
}

/* Bills page (cart + submit + printable invoice) */
async function initBills() {
  const customerSelect = document.getElementById('customer-select');
  const productSelect = document.getElementById('product-select');
  const itemPrice = document.getElementById('item-price');
  const itemQty = document.getElementById('item-qty');
  const addBtn = document.getElementById('add-to-cart');
  const cartTable = document.querySelector('#cart-table tbody');
  const cartTotalEl = document.getElementById('cart-total');
  const submitBtn = document.getElementById('submit-bill');
  const paymentMode = document.getElementById('payment-mode');
  const billResult = document.getElementById('bill-result');
  const printBtn = document.getElementById('print-invoice');

  let products = [];
  let customers = [];
  let cart = [];
  let lastCreated = null; // store last created bill + items

  async function loadData() {
    products = await fetchJSON(`${API_BASE}/products`);
    customers = await fetchJSON(`${API_BASE}/customers`);

    productSelect.innerHTML = '';
    products.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = `${p.name} (Stock: ${p.quantity_in_stock})`;
      opt.dataset.price = p.price;
      opt.dataset.stock = p.quantity_in_stock;
      productSelect.appendChild(opt);
    });

    customerSelect.innerHTML = '<option value="">--Select customer (optional)--</option>';
    customers.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = `${c.name} ${c.phone ? '- ' + c.phone : ''}`;
      customerSelect.appendChild(opt);
    });

    // set price when product changes
    if (productSelect.selectedOptions[0]) {
      itemPrice.value = productSelect.selectedOptions[0].dataset.price || 0;
    }
  }

  productSelect.addEventListener('change', () => {
    const opt = productSelect.selectedOptions[0];
    itemPrice.value = opt ? (opt.dataset.price || 0) : 0;
    itemQty.value = 1;
  });

  function renderCart() {
    cartTable.innerHTML = '';
    let total = 0;
    cart.forEach((it, idx) => {
      const subtotal = Number(it.quantity) * Number(it.price_at_sale);
      total += subtotal;
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${it.product_name}</td><td>${it.quantity}</td><td>${it.price_at_sale}</td><td>${subtotal.toFixed(2)}</td>
        <td><button data-idx="${idx}" class="remove">Remove</button></td>`;
      cartTable.appendChild(tr);
    });
    cartTotalEl.textContent = total.toFixed(2);
  }

  addBtn.addEventListener('click', (e) => {
    e.preventDefault();
    const sel = productSelect.selectedOptions[0];
    if (!sel) { alert('Select product'); return; }
    const product_id = sel.value;
    const product_name = sel.textContent;
    const price_at_sale = parseFloat(itemPrice.value) || 0;
    const quantity = parseFloat(itemQty.value) || 0;
    const available = parseFloat(sel.dataset.stock) || 0;
    if (quantity <= 0) { alert('Quantity must be > 0'); return; }
    if (quantity > available) { alert('Quantity exceeds available stock'); return; }
    cart.push({ product_id, product_name, quantity, price_at_sale });
    renderCart();
  });

  cartTable.addEventListener('click', (e) => {
    if (e.target.classList.contains('remove')) {
      const idx = Number(e.target.dataset.idx);
      cart.splice(idx, 1);
      renderCart();
    }
  });

  function createInvoiceHTML(bill, items) {
    // bill: { id, customer_id, total_amount, date, payment_mode, ... }
    // items: [{ product_name, quantity, price_at_sale, subtotal }, ...]
    const shopName = 'My Shop';
    const dateStr = bill.date ? new Date(bill.date).toLocaleString() : new Date().toLocaleString();
    const customerName = (customers.find(c => String(c.id) === String(bill.customer_id)) || {}).name || 'Walk-in';
    const rowsHtml = items.map(it => `
      <tr>
        <td>${escapeHtml(it.product_name)}</td>
        <td style="text-align:right">${it.quantity}</td>
        <td style="text-align:right">${Number(it.price_at_sale).toFixed(2)}</td>
        <td style="text-align:right">${Number(it.subtotal).toFixed(2)}</td>
      </tr>`).join('');

    const html = `
      <!doctype html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Invoice #${bill.id}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; color: #111; }
          h1 { margin: 0 0 8px 0; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; }
          th, td { padding: 6px 8px; border-bottom: 1px solid #ccc; }
          th { text-align: left; }
          tfoot td { font-weight: bold; }
          .meta { margin-top: 8px; }
          @media print {
            button { display: none; }
            body { margin: 0; }
          }
        </style>
      </head>
      <body>
        <h1>${shopName}</h1>
        <div class="meta">
          <div>Invoice #: ${bill.id}</div>
          <div>Date: ${dateStr}</div>
          <div>Customer: ${escapeHtml(customerName)}</div>
          <div>Payment: ${escapeHtml(bill.payment_mode || 'cash')}</div>
        </div>

        <table>
          <thead>
            <tr><th>Product</th><th style="text-align:right">Qty</th><th style="text-align:right">Price</th><th style="text-align:right">Subtotal</th></tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3" style="text-align:right">Total</td>
              <td style="text-align:right">${Number(bill.total_amount).toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>

        <p>Thank you for your purchase.</p>
        <button onclick="window.print()">Print</button>
      </body>
      </html>
    `;
    return html;
  }

  function escapeHtml(str) {
    if (str == null) return '';
    return String(str).replace(/[&<>"']/g, function (m) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m];
    });
  }

  function openInvoiceWindow(html, autoPrint = false) {
    const w = window.open('', '_blank', 'width=800,height=900');
    if (!w) {
      alert('Popup blocked. Allow popups for this site to print the invoice, or use the Print button appended.');
      return;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
    if (autoPrint) {
      // allow the document to render first
      w.focus();
      setTimeout(() => {
        try { w.print(); } catch (e) { console.error('Print failed', e); }
      }, 300);
    }
  }

  submitBtn.addEventListener('click', async () => {
    if (cart.length === 0) { alert('Cart is empty'); return; }
    const payload = {
      customer_id: customerSelect.value || null,
      payment_mode: paymentMode.value || 'cash',
      items: cart.map(it => ({ product_id: it.product_id, quantity: it.quantity, price_at_sale: it.price_at_sale }))
    };
    try {
      const result = await fetchJSON(`${API_BASE}/bills`, { method: 'POST', body: JSON.stringify(payload) });
      // API returns { bill: {...}, items: [...] }
      lastCreated = result;
      const bill = result.bill;
      const items = result.items || [];

      billResult.innerHTML = `<pre>Bill created: ID ${bill.id}</pre>`;
      printBtn.style.display = 'inline-block';

      // attach print handler
      printBtn.onclick = () => {
        const html = createInvoiceHTML(bill, items);
        openInvoiceWindow(html, false); // false => open and let user click Print (or click auto by changing to true)
      };

      // Optionally auto-open printable invoice (uncomment if desired)
      // const html = createInvoiceHTML(bill, items);
      // openInvoiceWindow(html, true);

      cart = [];
      renderCart();
      // reload product list to reflect stock changes
      loadData();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  });

  await loadData();
  renderCart();
}

/* Initialize page based on pathname */
(function initPage() {
  const path = location.pathname.split('/').pop();
  if (path === '' || path === 'index.html') initDashboard();
  else if (path === 'products.html') initProducts();
  else if (path === 'customers.html') initCustomers();
  else if (path === 'bills.html') initBills();
})();