-- Vehicle Service Management System - Database Schema (Oracle SQL)
-- Drop existing tables to ensure clean setup (in reverse dependency order)
BEGIN
    FOR r IN (SELECT table_name FROM user_tables WHERE table_name IN (
        'PAYMENTS', 'INVOICES', 'SERVICE_PARTS_USAGE', 'SERVICE_RECORDS', 
        'BOOKINGS', 'SPARE_PARTS', 'MECHANICS', 'VEHICLES', 'CUSTOMERS'
    )) LOOP
        EXECUTE IMMEDIATE 'DROP TABLE ' || r.table_name || ' CASCADE CONSTRAINTS';
    END LOOP;
END;
/

-- 1. CUSTOMERS TABLE
CREATE TABLE CUSTOMERS (
    customer_id NUMBER GENERATED ALWAYS AS IDENTITY START WITH 1001 INCREMENT BY 1,
    name VARCHAR2(100) NOT NULL,
    phone VARCHAR2(15) NOT NULL UNIQUE,
    email VARCHAR2(100) NOT NULL UNIQUE,
    password VARCHAR2(255) NOT NULL, -- Hashed password for security
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_customers PRIMARY KEY (customer_id)
);

-- 2. VEHICLES TABLE
CREATE TABLE VEHICLES (
    vehicle_id NUMBER GENERATED ALWAYS AS IDENTITY START WITH 2001 INCREMENT BY 1,
    customer_id NUMBER NOT NULL,
    vehicle_number VARCHAR2(20) NOT NULL UNIQUE,
    brand VARCHAR2(50) NOT NULL,
    model VARCHAR2(50) NOT NULL,
    year NUMBER(4) NOT NULL,
    mileage NUMBER(8) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_vehicles PRIMARY KEY (vehicle_id),
    CONSTRAINT fk_vehicles_customer FOREIGN KEY (customer_id) REFERENCES CUSTOMERS(customer_id) ON DELETE CASCADE,
    CONSTRAINT chk_vehicle_year CHECK (year >= 1900 AND year <= 2100)
);

-- 3. MECHANICS TABLE
CREATE TABLE MECHANICS (
    mechanic_id NUMBER GENERATED ALWAYS AS IDENTITY START WITH 3001 INCREMENT BY 1,
    name VARCHAR2(100) NOT NULL,
    phone VARCHAR2(15) NOT NULL UNIQUE,
    specialty VARCHAR2(100),
    status VARCHAR2(20) DEFAULT 'Available',
    CONSTRAINT pk_mechanics PRIMARY KEY (mechanic_id),
    CONSTRAINT chk_mechanic_status CHECK (status IN ('Available', 'Busy'))
);

-- 4. SPARE_PARTS TABLE
CREATE TABLE SPARE_PARTS (
    part_id NUMBER GENERATED ALWAYS AS IDENTITY START WITH 4001 INCREMENT BY 1,
    name VARCHAR2(100) NOT NULL UNIQUE,
    stock_quantity NUMBER(6) NOT NULL CHECK (stock_quantity >= 0),
    cost_price NUMBER(10, 2) NOT NULL CHECK (cost_price >= 0),
    selling_price NUMBER(10, 2) NOT NULL CHECK (selling_price >= 0),
    CONSTRAINT pk_spare_parts PRIMARY KEY (part_id),
    CONSTRAINT chk_prices CHECK (selling_price >= cost_price)
);

-- 5. BOOKINGS TABLE
CREATE TABLE BOOKINGS (
    booking_id NUMBER GENERATED ALWAYS AS IDENTITY START WITH 5001 INCREMENT BY 1,
    customer_id NUMBER NOT NULL,
    vehicle_id NUMBER NOT NULL,
    service_type VARCHAR2(50) NOT NULL,
    booking_date DATE NOT NULL,
    booking_time VARCHAR2(10) NOT NULL, -- e.g., '09:00 AM', '02:00 PM'
    status VARCHAR2(20) DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_bookings PRIMARY KEY (booking_id),
    CONSTRAINT fk_bookings_customer FOREIGN KEY (customer_id) REFERENCES CUSTOMERS(customer_id) ON DELETE CASCADE,
    CONSTRAINT fk_bookings_vehicle FOREIGN KEY (vehicle_id) REFERENCES VEHICLES(vehicle_id) ON DELETE CASCADE,
    CONSTRAINT chk_booking_status CHECK (status IN ('Pending', 'Confirmed', 'Cancelled')),
    CONSTRAINT chk_service_type CHECK (service_type IN ('Oil Change', 'Full Service', 'Brake Repair', 'Engine Repair', 'General Diagnosis'))
);

-- 6. SERVICE_RECORDS TABLE
CREATE TABLE SERVICE_RECORDS (
    record_id NUMBER GENERATED ALWAYS AS IDENTITY START WITH 6001 INCREMENT BY 1,
    booking_id NUMBER NOT NULL UNIQUE,
    vehicle_id NUMBER NOT NULL,
    mechanic_id NUMBER NOT NULL,
    service_date DATE DEFAULT SYSDATE,
    notes VARCHAR2(1000),
    status VARCHAR2(20) DEFAULT 'In Progress',
    service_charge NUMBER(10, 2) DEFAULT 0.00 NOT NULL CHECK (service_charge >= 0),
    CONSTRAINT pk_service_records PRIMARY KEY (record_id),
    CONSTRAINT fk_records_booking FOREIGN KEY (booking_id) REFERENCES BOOKINGS(booking_id) ON DELETE CASCADE,
    CONSTRAINT fk_records_vehicle FOREIGN KEY (vehicle_id) REFERENCES VEHICLES(vehicle_id) ON DELETE CASCADE,
    CONSTRAINT fk_records_mechanic FOREIGN KEY (mechanic_id) REFERENCES MECHANICS(mechanic_id) ON DELETE CASCADE,
    CONSTRAINT chk_record_status CHECK (status IN ('In Progress', 'Completed'))
);

-- 7. SERVICE_PARTS_USAGE TABLE
CREATE TABLE SERVICE_PARTS_USAGE (
    usage_id NUMBER GENERATED ALWAYS AS IDENTITY START WITH 7001 INCREMENT BY 1,
    record_id NUMBER NOT NULL,
    part_id NUMBER NOT NULL,
    quantity NUMBER(4) NOT NULL CHECK (quantity > 0),
    price_at_usage NUMBER(10, 2) NOT NULL CHECK (price_at_usage >= 0),
    CONSTRAINT pk_service_parts_usage PRIMARY KEY (usage_id),
    CONSTRAINT fk_usage_record FOREIGN KEY (record_id) REFERENCES SERVICE_RECORDS(record_id) ON DELETE CASCADE,
    CONSTRAINT fk_usage_part FOREIGN KEY (part_id) REFERENCES SPARE_PARTS(part_id) ON DELETE CASCADE
);

-- 8. INVOICES TABLE
CREATE TABLE INVOICES (
    invoice_id NUMBER GENERATED ALWAYS AS IDENTITY START WITH 8001 INCREMENT BY 1,
    record_id NUMBER NOT NULL UNIQUE,
    service_charge NUMBER(10, 2) NOT NULL CHECK (service_charge >= 0),
    parts_charge NUMBER(10, 2) DEFAULT 0.00 NOT NULL CHECK (parts_charge >= 0),
    total_amount NUMBER(10, 2) NOT NULL CHECK (total_amount >= 0),
    payment_status VARCHAR2(20) DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_invoices PRIMARY KEY (invoice_id),
    CONSTRAINT fk_invoices_record FOREIGN KEY (record_id) REFERENCES SERVICE_RECORDS(record_id) ON DELETE CASCADE,
    CONSTRAINT chk_payment_status CHECK (payment_status IN ('Pending', 'Paid'))
);

-- 9. PAYMENTS TABLE
CREATE TABLE PAYMENTS (
    payment_id NUMBER GENERATED ALWAYS AS IDENTITY START WITH 9001 INCREMENT BY 1,
    invoice_id NUMBER NOT NULL,
    payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    payment_method VARCHAR2(50) NOT NULL, -- e.g., 'Card', 'Cash'
    amount NUMBER(10, 2) NOT NULL CHECK (amount > 0),
    status VARCHAR2(20) DEFAULT 'Success',
    CONSTRAINT pk_payments PRIMARY KEY (payment_id),
    CONSTRAINT fk_payments_invoice FOREIGN KEY (invoice_id) REFERENCES INVOICES(invoice_id) ON DELETE CASCADE,
    CONSTRAINT chk_pay_status CHECK (status IN ('Success', 'Failed'))
);
