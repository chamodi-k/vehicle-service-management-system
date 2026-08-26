# GearShift: Vehicle Service Management System

A modern, full-stack **Vehicle Service Management System** designed for auto service centers, built using **React**, **Node.js (Express)**, and **Oracle Database (SQL & PL/SQL)**.

This portfolio project showcases advanced SQL techniques, database relationships, security, and automated transaction handling using PL/SQL stored procedures and triggers.

---

## 🛠 Tech Stack
* **Frontend:** React (Vite), Vanilla CSS (Sleek Dark Mode & Glassmorphism), Lucide Icons
* **Backend:** Node.js, Express.js, REST API
* **Database:** Oracle Database (connected via `node-oracledb` Thin Mode)
* **Database Logic:** PL/SQL Procedures & Triggers for automation and integrity
* **Version Control:** Git & GitHub

---

## 📂 Project Structure
```text
vehicle-service-management/
│
├── frontend/             # React Client UI
│   ├── src/
│   │   ├── components/   # UI Views & Sub-dashboards
│   │   ├── App.jsx       # Client routing & authentication controllers
│   │   ├── index.css     # Premium custom CSS stylesheets
│   │   └── main.jsx      # Vite React mount point
│   └── package.json
│
├── backend/              # Node.js + Express API
│   ├── config/
│   │   └── db.js         # Oracle DB Connection Pool (Thin Mode Setup)
│   ├── middleware/
│   │   └── auth.js       # JWT validation middleware
│   ├── routes/
│   │   ├── auth.js       # Customer registration & multi-role Login
│   │   ├── customer.js   # Customer endpoints (Vehicles, Bookings, Payment, History)
│   │   ├── admin.js      # Administrative workflows (Confirmations, Mechanics, Stock)
│   │   └── mechanic.js   # Mechanic actions (Jobs tracking, Spare parts logging)
│   ├── .env.example      # Template for environment variables
│   └── package.json
│
├── database/             # Oracle SQL & PL/SQL Database Logic
│   ├── schema.sql        # Table DDL & Relationships
│   ├── triggers.sql      # PL/SQL Triggers (Stock update, Auto-invoicing)
│   ├── procedures.sql    # PL/SQL Stored Procedures
│   └── seed.sql          # Seed scripts (Parts, Mechanics, Demo Account)
│
├── .gitignore
└── README.md
```

---

## ⚙️ Database & PL/SQL Design

### 1. Tables & Relationships
* **`CUSTOMERS`**: Stores profile information and encrypted credentials.
* **`VEHICLES`**: Stores car brands, plate numbers, and mileage (linked to `CUSTOMERS`).
* **`MECHANICS`**: Tracks mechanic statuses (`Available` vs `Busy`).
* **`SPARE_PARTS`**: Tracks stock quantities, cost prices, and selling prices.
* **`BOOKINGS`**: Contains service requests (linked to `CUSTOMERS` and `VEHICLES`).
* **`SERVICE_RECORDS`**: Created when a booking is confirmed and a mechanic is assigned.
* **`SERVICE_PARTS_USAGE`**: Connects used spare parts to a specific service record.
* **`INVOICES`**: Holds calculated amounts (Service flat fee + parts used cost).
* **`PAYMENTS`**: Records transactions linked to invoices.

### 2. PL/SQL Triggers
* **`trg_update_stock_on_parts_usage`**: Auto-populates parts pricing at the time of service and decrements inventory stock. Triggers an exception if the stock quantity drops below zero.
* **`trg_auto_invoice_on_service_complete`**: Automatically calculates the total amount (labor charge + cumulative price of used parts), generates a billing invoice, and releases the assigned mechanic (`status = 'Available'`) when a service record status is changed to `Completed`.

### 3. PL/SQL Stored Procedures
* **`sp_register_customer`**: Registers a customer, checking for unique phone and email records.
* **`sp_create_booking`**: Validates vehicle ownership before accepting booking records.
* **`sp_assign_mechanic`**: Confirms a booking, sets the mechanic to `Busy`, and initializes a service record in progress.
* **`sp_complete_service`**: Updates service records to `Completed` (fires the invoicing trigger).
* **`sp_process_payment`**: Validates payment sums, logs transaction success, and marks invoices as `Paid`.

---

## 🚀 Setup Instructions

### Prerequisites
* **Node.js** (v18+ recommended)
* **Oracle Database** (XE or Enterprise Edition)

### Step 1: Configure Oracle Database
Execute the SQL scripts located in the `/database` folder in order on your Oracle SQL instance (e.g., using SQL Developer, SQL*Plus, or DBeaver):
1. Run `schema.sql` (Creates tables & keys)
2. Run `triggers.sql` (Registers PL/SQL triggers)
3. Run `procedures.sql` (Registers stored procedures)
4. Run `seed.sql` (Populates mechanics list, parts list, and one customer)

### Step 2: Configure Backend API
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` into a new file named `.env`:
   ```bash
   cp .env.example .env
   ```
4. Edit the `.env` file and replace the database variables with your local Oracle Database settings:
   ```env
   DB_USER=your_username (e.g., system)
   DB_PASSWORD=your_password
   DB_CONNECT_STRING=localhost:1521/your_service_name (e.g., XE or orcl)
   ```
5. Start the backend:
   ```bash
   npm run dev
   ```
   *(Running in development watch mode on `http://localhost:5000`)*

### Step 3: Configure Frontend UI
1. Open a new terminal window and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite React client:
   ```bash
   npm run dev
   ```
4. Open your browser to `http://localhost:5173`.

---

## 💡 Quick Demo Walkthrough

### 🔑 Default Logins (From Seed Data)
* **Customer Dashboard:** Log in as `john@example.com` / Password: `password123`.
* **Admin Dashboard:** Log in as `admin@system.com` / Password: `admin123`.
* **Mechanic Dashboard:** Log in using phone number `0771234567` (Sunil Perera).

### 🔄 The System Flow in Action
1. **Customer Login & Booking:** Log in as John. Add a vehicle, then navigate to **Book Service** and request a "Brake Repair".
2. **Admin Assignment:** Log in as Admin. Go to **Manage Bookings**. Locate John's pending booking, click **Assign**, choose mechanic Sunil Perera, set a flat charge, and submit.
3. **Mechanic Workspace:** Log in as Sunil (Mechanic) by entering his phone `0771234567`.
   * Click **Log Spare Parts**. Add "Front Brake Pads Set" with a quantity of `1` (updates inventory).
   * Click **Mark Job Completed**, write completion notes, and click **Confirm**.
4. **Auto-billing Trigger:** Oracle Database automatically decrements the brake pads stock by 1 and inserts a pending invoice combining Sunil's labor charge + the selling price of the brake pads.
5. **Customer Payment:** Log back in as John. Under **Service History**, view the invoice breakdown. Click **Pay**, choose a method, and mock pay. The invoice status updates to `Paid`.

---

## 📤 Push Project to GitHub

To upload this system to your GitHub portfolio using VS Code:
1. Open VS Code and open this folder (`vehicle-service-management`).
2. Open the terminal in VS Code and run:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Complete Vehicle Service Management System with Oracle SQL & PL/SQL"
   ```
3. Create a new repository on your GitHub account.
4. Copy the remote URL and run in your terminal:
   ```bash
   git remote add origin YOUR_GITHUB_REPO_URL
   git branch -M main
   git push -u origin main
   ```
