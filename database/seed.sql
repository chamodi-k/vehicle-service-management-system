-- Vehicle Service Management System - Seed Data (Oracle SQL)

-- 1. SEED MECHANICS
INSERT INTO MECHANICS (name, phone, specialty, status)
VALUES ('Sunil Perera', '0771234567', 'Engine Repair', 'Available');

INSERT INTO MECHANICS (name, phone, specialty, status)
VALUES ('Nimal Silva', '0719876543', 'Brake Repair', 'Available');

INSERT INTO MECHANICS (name, phone, specialty, status)
VALUES ('Kamal Fernando', '0754567890', 'Full Service and Tuning', 'Available');

INSERT INTO MECHANICS (name, phone, specialty, status)
VALUES ('Aruna Shantha', '0722223333', 'General Diagnosis and Wiring', 'Available');


-- 2. SEED SPARE PARTS
INSERT INTO SPARE_PARTS (name, stock_quantity, cost_price, selling_price)
VALUES ('Mobil 1 Engine Oil (4L)', 50, 8500.00, 10500.00);

INSERT INTO SPARE_PARTS (name, stock_quantity, cost_price, selling_price)
VALUES ('OEM Oil Filter', 100, 1500.00, 2200.00);

INSERT INTO SPARE_PARTS (name, stock_quantity, cost_price, selling_price)
VALUES ('Front Brake Pads Set', 30, 6000.00, 8500.00);

INSERT INTO SPARE_PARTS (name, stock_quantity, cost_price, selling_price)
VALUES ('Rear Brake Pads Set', 30, 5000.00, 7500.00);

INSERT INTO SPARE_PARTS (name, stock_quantity, cost_price, selling_price)
VALUES ('Spark Plug (Denso Iridium)', 200, 1800.00, 2500.00);

INSERT INTO SPARE_PARTS (name, stock_quantity, cost_price, selling_price)
VALUES ('Engine Air Filter', 40, 2200.00, 3200.00);

INSERT INTO SPARE_PARTS (name, stock_quantity, cost_price, selling_price)
VALUES ('AC Cabin Filter', 40, 1800.00, 2600.00);

INSERT INTO SPARE_PARTS (name, stock_quantity, cost_price, selling_price)
VALUES ('12V Car Battery (Amaron)', 15, 22000.00, 27500.00);

INSERT INTO SPARE_PARTS (name, stock_quantity, cost_price, selling_price)
VALUES ('Brake Fluid Dot 4 (500ml)', 60, 1200.00, 1800.00);


-- 3. SEED A DEMO CUSTOMER
-- Password: password123
INSERT INTO CUSTOMERS (name, phone, email, password)
VALUES (
    'John Doe',
    '0777777777',
    'john@example.com',
    '$2a$10$tMh4HkHnLgB5C9C8oDkG.uzt1G3tL7Xk6JvJc6GfXn6gE6QhN8kIe'
);


-- 4. SEED A DEMO VEHICLE FOR JOHN DOE
-- Customer ID: 1001
INSERT INTO VEHICLES (
    customer_id,
    vehicle_number,
    brand,
    model,
    year,
    mileage
)
VALUES (
    1001,
    'WP CAA-4567',
    'Toyota',
    'Prius',
    2018,
    75000
);


-- Save all changes
COMMIT;