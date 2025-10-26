# Shop Management (Minimal)

This repository contains a minimal shop management system:
- Backend: Node.js + Express + MySQL
- Frontend: simple HTML + Bootstrap pages
- Features: manage products, customers, and generate bills (with stock update)

Quickstart:
1. Copy `.env.example` to `.env` and set DB credentials.
2. Create the database and tables:
   - Run the SQL in `backend/schema.sql` (or import using your MySQL client).
3. Install deps:
   - npm install
4. Start server:
   - npm run dev  (requires nodemon) or npm start
5. Open frontend files in a browser:
   - frontend/index.html, frontend/products.html, frontend/customers.html, frontend/bills.html

API base: http://localhost:4000/api