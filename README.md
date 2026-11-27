# RestoPro-Restaurant-Management
# RestoPro – Restaurant Management System

## 1. Project Overview

RestoPro is a web-based Restaurant Management System developed to simplify and manage daily restaurant operations.

The application allows an administrator to manage food menus, customer orders, restaurant tables, reservations and inventory. It also provides sales reports and low-stock alerts to improve restaurant management.

## 2. Objectives

- To manage restaurant operations digitally.
- To simplify food menu and order management.
- To manage restaurant tables and customer reservations.
- To automatically update inventory when orders are placed.
- To provide daily sales reports.
- To alert administrators when inventory reaches its minimum stock level.
- To provide secure administrator login.

## 3. Technologies Used

### Frontend
- HTML5
- CSS3
- JavaScript
- Chart.js

### Backend
- Node.js
- Express.js

### Database
- SQLite

### Additional Packages
- CORS
- dotenv
- bcryptjs
- jsonwebtoken

## 4. Main Features

### Admin Authentication
- Administrator login and registration.
- Password hashing using bcryptjs.
- JWT-based authentication.
- Protected API routes.

### Dashboard
- Total orders.
- Total sales.
- Available tables.
- Total menu items.
- Low-stock alerts.
- Recent orders.

### Menu Management
- Add new food items.
- View menu items.
- Update food details.
- Delete menu items.
- Manage food prices and availability.

### Order Management
- Place customer orders.
- Select multiple menu items.
- Calculate order totals automatically.
- Update order status.
- Track pending, preparing, completed and cancelled orders.

### Table Management
- View restaurant tables.
- Check table capacity.
- Update table status.
- Manage table availability.

### Reservation Management
- Create customer reservations.
- Check table availability.
- Select reservation date and time.
- Check guest capacity.
- Cancel reservations.

### Inventory Management
- Add inventory items.
- Update stock quantities.
- Delete inventory items.
- Set minimum stock levels.
- Display low-stock and out-of-stock alerts.
- Automatically deduct ingredient quantities when orders are placed.

### Reports and Analytics
- View daily sales.
- View total orders.
- View completed and cancelled orders.
- Display sales history.
- Visualize sales using Chart.js.

## 5. Project Folder Structure

```text
RestaurantManagement/
│
├── database/
│   ├── db.js
│   └── restaurant.db
│
├── middleware/
│   └── authMiddleware.js
│
├── routes/
│   ├── authRoutes.js
│   ├── menuRoutes.js
│   ├── orderRoutes.js
│   ├── tableRoutes.js
│   ├── reservationRoutes.js
│   ├── inventoryRoutes.js
│   └── reportsRoutes.js
│
├── public/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── .env
├── .gitignore
├── package.json
├── package-lock.json
├── server.js
└── README.md
```

## 6. Installation and Setup

### Prerequisites

Install the following:
- Node.js
- npm
- Visual Studio Code

### Step 1: Open the project

Open the RestaurantManagement folder in Visual Studio Code.

### Step 2: Install dependencies

Open the terminal and execute:

```bash
npm install
```

If dependencies are not already installed, execute:

```bash
npm install express sqlite3 cors dotenv bcryptjs jsonwebtoken
```

### Step 3: Configure environment variables

Create a `.env` file in the project root folder.

```env
PORT=5000
JWT_SECRET=your_secure_secret_key
```

Use a private, strong JWT secret in actual deployment.

### Step 4: Start the backend server

```bash
npm run dev
```

### Step 5: Open the application

Open the browser and visit:

```text
http://localhost:5000
```

Log in using the administrator account created during registration.

## 7. API Endpoints

| Module | Method | Endpoint |
|---|---|---|
| Authentication | POST | `/api/auth/register` |
| Authentication | POST | `/api/auth/login` |
| Menu | GET | `/api/menu` |
| Menu | POST | `/api/menu` |
| Menu | PUT | `/api/menu/:id` |
| Menu | DELETE | `/api/menu/:id` |
| Orders | GET | `/api/orders` |
| Orders | POST | `/api/orders` |
| Orders | PUT | `/api/orders/:id` |
| Tables | GET | `/api/tables` |
| Tables | GET | `/api/tables/available` |
| Tables | PUT | `/api/tables/:id` |
| Reservations | GET | `/api/reservations` |
| Reservations | POST | `/api/reservations` |
| Reservations | PUT | `/api/reservations/:id/cancel` |
| Inventory | GET | `/api/inventory` |
| Inventory | POST | `/api/inventory` |
| Inventory | PUT | `/api/inventory/:id` |
| Inventory | DELETE | `/api/inventory/:id` |
| Inventory | GET | `/api/inventory/low-stock` |
| Reports | GET | `/api/reports` |

Protected endpoints require a valid JWT access token.

## 8. Database Tables

The SQLite database contains the following main tables:

1. **admins** – Stores administrator account details.
2. **menu_items** – Stores food menu information.
3. **orders** – Stores customer order details.
4. **order_items** – Stores individual items belonging to orders.
5. **restaurant_tables** – Stores restaurant table information.
6. **reservations** – Stores customer reservation details.
7. **inventory** – Stores ingredient and stock information.
8. **menu_ingredients** – Connects menu items with the ingredients required to prepare them.

## 9. Automatic Inventory Management

When a customer order is placed:

1. The system receives the selected menu items and quantities.
2. It calculates the total order amount.
3. It checks the associated ingredient requirements.
4. It deducts the required quantities from inventory.
5. It updates the inventory records.
6. It identifies items that have reached their minimum stock levels.

This helps prevent inventory shortages and improves stock management.

## 10. Security Features

- Passwords are hashed using bcryptjs.
- JWT authentication is used for administrator access.
- Protected routes prevent unauthorized API access.
- Environment variables are used to store sensitive configuration.

## 11. Future Enhancements

- Online food ordering.
- Payment gateway integration.
- Customer registration and login.
- Email notifications for reservations.
- Printable bills and invoices.
- Advanced sales analytics.
- Multiple administrator roles.

## 12. Conclusion

RestoPro provides an integrated solution for managing restaurant activities. It combines menu management, order processing, table reservations, inventory tracking and sales reporting in one application.

The project demonstrates the practical use of frontend technologies, Node.js, Express.js and SQLite to develop a full-stack web application.

---

**Project Name:** RestoPro – Restaurant Management System

**Project Type:** Full-Stack Web Application

**Backend:** Node.js and Express.js

**Database:** SQLite
