# StockPilot – Inventory Management for Small Shops

StockPilot is a full-stack MERN application that helps small shop owners (kirana stores, stationery shops, small warehouses) know exactly what is on their shelves. Every product has a live stock level. Every unit that comes in or goes out is recorded as a stock movement with a running balance. The dashboard shows what needs reordering and how much the inventory is worth.

## The problem

Many small businesses still track stock in notebooks or spreadsheets. Counts drift, items run out without anyone noticing, and nobody can say why the numbers changed. StockPilot solves this with three rules:

1. **Stock only changes through movements.** These are stock in (purchases), stock out (sales or damage), and adjustments (physical counts). The quantity is never edited directly, so every change has an audit trail.
2. **Stock can never go negative.** The out-of-stock check and the decrement happen in one atomic database operation, so even simultaneous sales cannot oversell.
3. **Problems surface automatically.** Products at or below their reorder level are flagged on the dashboard.

## Features

- **Product catalogue (CRUD).** Each product has a name, a unique SKU (normalised to uppercase), category, unit, cost and selling price, reorder level, supplier and description. The form shows the live margin and warns when the selling price is below cost.
- **Opening stock.** Initial quantity is recorded as the product's first stock-in movement.
- **Stock movements:**
  - **Stock in** adds units, for example a purchase order.
  - **Stock out** removes units, and is rejected with a clear message if there isn't enough stock.
  - **Adjustment** sets the counted quantity and requires a reason. The signed difference is stored.
  - Every movement stores the balance after it and an optional reference (invoice or PO number).
- **Live balance preview.** The movement form shows the new balance before you submit.
- **Stock history.** History is available per product and globally, filterable by movement type, with pagination.
- **Dashboard.** Shows stock value at cost and at retail, potential profit, unit totals, low-stock and out-of-stock counts, a "reorder soon" list, value by category, and recent movements.
- **Search, filter, sort and paginate products.** Search by name, SKU or supplier, filter by category or stock level, and sort by name, lowest stock, newest or recently updated. Filters live in the URL.
- **Validation and error handling.** Instant client-side checks, plus authoritative Zod validation on the API, with field-level errors shown inline (including "SKU already in use" from the database's unique index).
- **Zero-install database option.** An embedded MongoDB server starts automatically for local development, with data persisted to disk.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, React Router 7, Axios, Vite |
| Backend | Node.js, Express 5 |
| Database | MongoDB with Mongoose 8 (local, Atlas, or embedded via `mongodb-memory-server`) |
| Validation | Zod (API), custom validators (forms) |
| Security | helmet, CORS, JSON body size limit |
| Testing | Vitest, Supertest, mongodb-memory-server, React Testing Library |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    P[Pages<br/>Dashboard · Products · Detail · History] --> A[api/inventory.js<br/>Axios]
  end
  A -- "/api/* (Vite proxy in dev)" --> R[Express routes]
  subgraph Server
    R --> V[validate middleware<br/>Zod]
    V --> C[Controllers]
    C --> PS[productService]
    C --> SS[stockService<br/>atomic stock updates]
    C --> DS[dashboardService<br/>aggregations]
    PS & SS & DS --> M[Mongoose models<br/>Product · StockMovement]
    E[Central error handler]
  end
  M --> DB[(MongoDB)]
```

### How a stock movement works

`POST /api/products/:id/movements` with `{ "type": "OUT", "quantity": 3 }`:

1. The `validate` middleware checks the payload against a Zod discriminated union. The quantity must be at least 1 for IN and OUT, and at least 0 for ADJUST, and an ADJUST needs a reason.
2. `stockService.applyToStock` runs **one atomic MongoDB update**:
   - **IN:** `findByIdAndUpdate(id, { $inc: { quantity: +n } })`
   - **OUT:** `findOneAndUpdate({ _id: id, quantity: { $gte: n } }, { $inc: { quantity: -n } })`. If nothing matches, the product is either missing (404) or doesn't have enough stock (409, "only X available").
   - **ADJUST:** `findByIdAndUpdate(id, { $set: { quantity: n } }, { new: false })`. Returning the old document gives the previous quantity atomically.
3. A `StockMovement` record is written with `change` and `balanceAfter`. If that write fails, the stock change is rolled back with an inverse `$inc`, so the quantity and the history never disagree.

The test suite fires 10 simultaneous sales of 1 unit against 5 in stock, and asserts that exactly 5 succeed and the final stock is 0.

### Project structure

```
stockpilot/
├── package.json              # root scripts: setup, dev, test, seed, build
├── server/
│   ├── src/
│   │   ├── app.js            # Express app factory (used by server and tests)
│   │   ├── server.js         # starts DB + HTTP server, graceful shutdown
│   │   ├── config/           # env loading, MongoDB connection
│   │   ├── middleware/       # validate, notFound, errorHandler
│   │   ├── models/           # Product, StockMovement
│   │   ├── validators/       # Zod schemas
│   │   ├── services/         # productService, stockService, dashboardService
│   │   ├── controllers/
│   │   └── routes/
│   ├── scripts/seed.js       # sample shop with 12 products and movements
│   └── tests/                # API integration tests
└── client/
    └── src/
        ├── api/              # Axios instance + endpoint functions
        ├── hooks/            # useProduct, useCategories, useUrlFilters, useDebounce
        ├── components/       # Layout, ProductForm, MovementForm, MovementTable…
        ├── pages/            # Dashboard, Products, ProductDetail, New/Edit, Movements
        └── utils/            # constants, currency/date formatting
```

### API reference

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/products` | List products. Query: `search`, `category`, `stock` (`low`, `out`), `sort` (`name`, `quantity`, `newest`, `updated`), `page`, `limit` |
| GET | `/api/products/categories` | Distinct categories |
| POST | `/api/products` | Create a product (optional `openingStock`) |
| GET | `/api/products/:id` | Get one product (includes the virtual `stockStatus`: `ok`, `low` or `out`) |
| PATCH | `/api/products/:id` | Update details. `quantity` is rejected; use movements instead |
| DELETE | `/api/products/:id` | Delete a product and its movements (returns 204) |
| GET | `/api/products/:id/movements` | Movement history for one product |
| POST | `/api/products/:id/movements` | Record IN, OUT or ADJUST. Returns `{ movement, product }` |
| GET | `/api/movements` | Global movement history. Query: `type`, `product`, `page`, `limit` |
| GET | `/api/dashboard` | Totals, reorder list, category breakdown, recent movements |
| GET | `/api/health` | Health check, including database connection state |

Errors always use the same shape:

```json
{ "success": false, "message": "Not enough stock: only 3 pcs available", "details": [{ "field": "quantity", "message": "Only 3 pcs available" }] }
```

## Setup and installation

**Prerequisites:** Node.js 20 or newer, and npm. You do not need to install MongoDB.

```bash
git clone <your-repo-url> stockpilot
cd stockpilot
npm run setup     # installs root, server and client dependencies and creates server/.env
```

### Database options

`server/.env` is created from `server/.env.example`:

- **Embedded (default):** `USE_EMBEDDED_DB=true`. A real MongoDB binary is downloaded on first run (about 100 MB, one time). Data is stored in `server/.mongo-data/`.
- **Your own MongoDB or Atlas:** set `USE_EMBEDDED_DB=false` and `MONGO_URI=mongodb+srv://…`.

## Running the application

```bash
npm run seed      # optional: loads a sample shop (resets products and movements)
npm run dev       # API on http://localhost:5001, React app on http://localhost:5174
```

Open <http://localhost:5174>.

> With the embedded database, run `npm run seed` while the dev server is stopped, because only one process can use the data directory at a time.

Other scripts:

```bash
npm test          # server API tests + client component tests
npm run build     # production build of the React app (client/dist)
NODE_ENV=production npm start   # Express serves the API and the built app on :5001
```

## Testing

The tests run against a throwaway in-memory MongoDB.

**Server (Vitest + Supertest)** covers:

- Product creation, including SKU normalisation, price rounding and the opening-stock movement.
- Field-level validation, and duplicate SKUs (case-insensitive) returning 409 with the field name.
- Updates, and the rejection of direct `quantity` edits.
- Search, category, stock-level filters and pagination.
- Categories, and cascade delete of a product's movements.
- Stock in, stock out, and oversell rejection that leaves the stock untouched.
- **Concurrent oversell protection.**
- Adjustments: the signed difference and the required reason.
- Movement validation (type, zero, decimal and string quantities).
- History ordering and filters.
- Dashboard totals and categories, including an empty inventory.

**Client (Vitest + React Testing Library)** covers:

- The movement form: the projected balance, oversell blocking, the submit payload and the reset after success.
- The product form: validation, number conversion, and hiding opening stock when editing.
- The below-cost warning.
- Currency formatting (₹ with Indian digit grouping).

### Manual test checklist

1. Create a product with an existing SKU in lowercase. You should see "already in use" on the SKU field.
2. Record a stock out larger than the current stock. The client blocks it. Then open the same product in two tabs, sell in one, and oversell in the other: the API returns 409 and the page refreshes the quantity.
3. Record an adjustment without a reason, then with one. Check the signed change in the history.
4. Filter products by "Needs reorder", refresh, and confirm the filter persists.
5. Delete a product and confirm its movements disappear from the global history.
6. Stop the API while the app is open and confirm the "Cannot reach the server" message and Retry button appear.

## Screenshots

<!-- Replace these with real screenshots after running the app (save them to docs/screenshots/). -->

| Dashboard | Products |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Products](docs/screenshots/products.png) |

| Product detail and stock movement | Stock history |
| --- | --- |
| ![Product detail](docs/screenshots/product-detail.png) | ![Stock history](docs/screenshots/movements.png) |

## Design decisions

- **Movements are the source of truth for changes, and `quantity` is a cached balance.** Storing the balance on the product keeps reads, filters and dashboards fast. Storing `balanceAfter` on each movement makes the history auditable.
- **Atomic conditional updates instead of read-check-write.** Reading the stock, checking it in JavaScript and then saving would let two requests both pass the check. The `$gte` filter makes it a single step. This works on a standalone MongoDB server, while multi-document transactions would require a replica set.
- **Compensation instead of transactions** for the movement insert, for the same reason. It is documented as a limitation below.
- **Prices are rounded to 2 decimals at the API boundary**, and dashboard sums are rounded as well.
- **`stockStatus` is a Mongoose virtual**, so the rule ("low" means quantity ≤ reorder level) lives in one place.

## Known limitations

- **No authentication.** StockPilot is built for a single shop on a trusted machine. Multi-user access would need login and roles (for example, owner versus staff).
- **No multi-document transactions.** If the server crashed between the stock update and the movement insert, the two could disagree. Running MongoDB as a replica set and wrapping both writes in a transaction would close this gap.
- Prices are stored as JavaScript numbers. For accounting-grade precision, store paise as integers or use `Decimal128`.
- Deleting a product also deletes its history. A real system would archive (soft delete) instead.
- There is no supplier management, purchase orders or barcode scanning yet.
- The embedded database is meant for local development. Use MongoDB Atlas or a managed instance in production.

## AI development experience (Code0)

> **TODO:** fill this in from your own experience. See [`docs/CODE0_USAGE.md`](docs/CODE0_USAGE.md) for the template and suggested activities.

I used the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) during development for:

1. **Task 1:** what I asked, how it helped, what I verified, and the outcome.
2. **Task 2:** …
3. **Task 3:** …

Overall reflection: where Code0 sped me up, where I had to correct it, and what I would do differently.
