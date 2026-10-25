# Shop Management

A small shop's back office: manage **products** and **customers**, generate **bills** that reduce stock
automatically, and see daily / monthly sales. Built as a DBMS course project on MySQL.

![Node.js](https://img.shields.io/badge/Node.js-0F2540?style=flat-square&logo=nodedotjs&logoColor=5FA04E)
![Express](https://img.shields.io/badge/Express-0F2540?style=flat-square&logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-0F2540?style=flat-square&logo=mysql&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap-0F2540?style=flat-square&logo=bootstrap&logoColor=white)

## Features

- **Products** — CRUD, current stock levels and top-selling items
- **Customers** — CRUD
- **Bills** — one bill with many items (`bills` + `bill_items`); stock is updated when a bill is generated
- **Reports** — daily and monthly sales summaries
- **Frontend** — plain HTML + Bootstrap pages served by the same Express server

## Database

`backend/schema.sql` creates four tables: `products`, `customers`, `bills`, `bill_items`.
Notes on the design are in [`DBMS.md`](DBMS.md).

## API (base `/api`)

| Resource | Routes |
| --- | --- |
| Products | `GET /products` · `GET /products/stock` · `GET /products/top-selling` · `GET/PUT/DELETE /products/:id` · `POST /products` |
| Customers | `GET /customers` · `GET/PUT/DELETE /customers/:id` · `POST /customers` |
| Bills | `POST /bills` · `GET /bills` · `GET /bills/:id` · `GET /bills/summary/daily` · `GET /bills/summary/monthly` |

## Run it locally

```bash
mysql -u root -p < backend/schema.sql
cp .env.example .env      # set DB_USER / DB_PASSWORD
npm install
npm run dev               # open http://localhost:4000
```
