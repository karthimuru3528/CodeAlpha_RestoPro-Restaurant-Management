
# 🍽️ RestoPro – Restaurant Management System

A full-stack web application designed to simplify and streamline restaurant operations. RestoPro provides a centralized dashboard for managing menus, orders, tables, reservations, inventory, and sales reports.

Built using **HTML, CSS, JavaScript, Node.js, Express.js, and PostgreSQL**.

## 🌐 Live Demo

**Live Website:** [RestoPro – Restaurant Management](https://codealpha-restopro-restaurant-management-uy7t.onrender.com/)


- **Email:** demo@example.com
- **Password:** RestoProDemo@2026

The demo account provides access to the restaurant management dashboard and its features.

**GitHub Repository:** [RestoPro on GitHub](https://github.com/karthimuru3528/RestoPro-Restaurant-Management)

**Demo video:** [Demo Video](https://github.com/user-attachments/assets/34447a55-dbff-4361-9691-d7a56ca8e9cd)

---

## 📌 Project Overview

RestoPro is a restaurant management system developed to reduce manual work and improve the efficiency of daily restaurant operations.

The application provides an admin dashboard where authorized administrators can manage restaurant activities, monitor orders, track inventory, handle reservations, and view sales analytics.

## ✨ Key Features

### 🔐 Admin Authentication
- Secure admin login system.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected API routes.

### 🍔 Menu Management
- Add, view, update, and manage menu items.
- Organize food items by category.
- Manage item prices and availability.

### 🛒 Order Management
- Create orders with multiple menu items.
- Select available restaurant tables.
- Track order statuses:
  - Pending
  - Preparing
  - Completed
  - Cancelled
- Automatically deduct inventory based on configured recipes.

### 🪑 Table Management
- View restaurant table availability.
- Automatically update table status after placing an order.
- Mark tables as Occupied for one hour after an order.
- Display Reserved status for active reservations.
- Automatically refresh table availability.

### 📅 Reservation Management
- Check table availability based on date, time, and guest count.
- Prevent conflicting reservations.
- Manage reservation details.
- Automatically manage reserved table status.

### 📦 Inventory Management
- Add and update inventory stock.
- Track ingredient quantities.
- Configure menu item ingredient requirements.
- Automatically deduct ingredients when orders are placed.
- Monitor low-stock inventory items.

### 📊 Reports & Analytics
- View today's sales.
- Track total orders.
- Monitor completed and cancelled orders.
- Visualize sales performance through a seven-day sales chart.

---

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and responsive layout |
| JavaScript | Frontend functionality |
| Node.js | Backend runtime |
| Express.js | REST API development |
| PostgreSQL | Database management |
| JWT | Authentication |
| bcryptjs | Password hashing |
| Chart.js | Sales analytics and charts |
| Render | Website deployment |
| Neon | Cloud PostgreSQL database |

---

## 🏗️ Project Structure

RestoPro/
│
├── database/
│   └── db.js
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
│   ├── reportsRoutes.js
│   └── menuIngredientRoutes.js
│
├── public/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── .env
├── .gitignore
├── package.json
└── server.js


---

## ⚙️ Installation and Setup

Follow these steps to run RestoPro locally.

### 1. Clone the Repository


git clone https://github.com/karthimuru3528/RestoPro-Restaurant-Management.git

### 2. Navigate to the Project Directory


cd RestoPro-Restaurant-Management


### 3. Install Dependencies


npm install


### 4. Configure Environment Variables

Create a `.env` file in the root directory and add:


PORT=5000
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_secure_jwt_secret


Replace the placeholder values with your own PostgreSQL connection string and a strong JWT secret.

**Important:** Never upload your `.env` file, database credentials, or authentication secrets to GitHub.

### 5. Start the Server


node server.js


### 6. Open the Application

Visit the following URL in your browser:


http://localhost:5000


Log in using your configured administrator account.

---

## 🗄️ Database

RestoPro uses PostgreSQL to store and manage restaurant information.

The database includes tables for:

- Admin accounts
- Menu items
- Restaurant tables
- Orders
- Reservations
- Inventory
- Menu ingredients

Relationships between menu items and inventory ingredients support automatic stock deduction during order processing.

---

## 🔄 Application Workflow

1. The administrator logs in securely.
2. Menu items and inventory ingredients are configured.
3. Orders are entered through the dashboard.
4. Available tables are selected for orders.
5. Inventory quantities are automatically updated.
6. Table and reservation statuses are managed automatically.
7. Sales and order information are displayed in the reports dashboard.

---

## 📸 Screenshots

Screenshots of the application can be added here to showcase its interface.

Recommended screenshots:

- Admin Login Page
- Main Dashboard
- Menu Management
- Order Management
- Table Management
- Reservation Management
- Inventory Management
- Reports & Analytics

To display screenshots, add image files to a `screenshots` folder and use:


![Dashboard](screenshots/dashboard.png)
![Menu Management](screenshots/menu.png)
![Order Management](screenshots/orders.png)
![Inventory Management](screenshots/inventory.png)
![Reports & Analytics](screenshots/reports.png)
---

## 🎯 Project Objectives

- Simplify restaurant administration.
- Reduce manual inventory tracking.
- Improve order and table management.
- Prevent reservation conflicts.
- Provide useful sales insights.
- Demonstrate full-stack web development skills.

---

## 🚀 Future Enhancements

- Customer-facing online ordering.
- Digital payment integration.
- Printable bills and invoices.
- Email and SMS notifications.
- Advanced business analytics.
- Multiple staff accounts with role-based permissions.

---

## 👨‍💻 Developer

**Karthikeyan M**

Full-Stack Web Development Project

**GitHub:** [karthimuru3528](https://github.com/karthimuru3528)

---

## 📄 License

This project is developed for educational and internship purposes. You may adapt it for learning and personal projects.

---
