-- Vehicle Service Management System - Stored Procedures (PL/SQL)

-- 1. Register Customer
CREATE OR REPLACE PROCEDURE sp_register_customer (
    p_name IN VARCHAR2,
    p_phone IN VARCHAR2,
    p_email IN VARCHAR2,
    p_password IN VARCHAR2,
    p_customer_id OUT NUMBER
) AS
    v_count NUMBER;
BEGIN
    -- Check if email already exists
    SELECT COUNT(*) INTO v_count FROM CUSTOMERS WHERE email = p_email;
    IF v_count > 0 THEN
        RAISE_APPLICATION_ERROR(-20002, 'Email address already registered.');
    END IF;

    -- Check if phone already exists
    SELECT COUNT(*) INTO v_count FROM CUSTOMERS WHERE phone = p_phone;
    IF v_count > 0 THEN
        RAISE_APPLICATION_ERROR(-20003, 'Phone number already registered.');
    END IF;

    -- Insert new customer
    INSERT INTO CUSTOMERS (name, phone, email, password)
    VALUES (p_name, p_phone, p_email, p_password)
    RETURNING customer_id INTO p_customer_id;
    
    COMMIT;
END;
/

-- 2. Book a Service
CREATE OR REPLACE PROCEDURE sp_create_booking (
    p_customer_id IN NUMBER,
    p_vehicle_id IN NUMBER,
    p_service_type IN VARCHAR2,
    p_booking_date IN DATE,
    p_booking_time IN VARCHAR2,
    p_booking_id OUT NUMBER
) AS
    v_owner_id NUMBER;
BEGIN
    -- Verify vehicle ownership
    BEGIN
        SELECT customer_id INTO v_owner_id 
        FROM VEHICLES 
        WHERE vehicle_id = p_vehicle_id;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20004, 'Vehicle not found.');
    END;

    IF v_owner_id != p_customer_id THEN
        RAISE_APPLICATION_ERROR(-20005, 'Vehicle does not belong to this customer.');
    END IF;

    -- Create booking
    INSERT INTO BOOKINGS (customer_id, vehicle_id, service_type, booking_date, booking_time, status)
    VALUES (p_customer_id, p_vehicle_id, p_service_type, p_booking_date, p_booking_time, 'Pending')
    RETURNING booking_id INTO p_booking_id;

    COMMIT;
END;
/

-- 3. Assign Mechanic (Admin Confirms Booking)
CREATE OR REPLACE PROCEDURE sp_assign_mechanic (
    p_booking_id IN NUMBER,
    p_mechanic_id IN NUMBER,
    p_service_charge IN NUMBER,
    p_record_id OUT NUMBER
) AS
    v_booking_status VARCHAR2(20);
    v_mechanic_status VARCHAR2(20);
    v_vehicle_id NUMBER;
BEGIN
    -- Get booking details
    BEGIN
        SELECT status, vehicle_id INTO v_booking_status, v_vehicle_id
        FROM BOOKINGS
        WHERE booking_id = p_booking_id;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20006, 'Booking not found.');
    END;

    -- Check if booking is already cancelled or confirmed
    IF v_booking_status = 'Cancelled' THEN
        RAISE_APPLICATION_ERROR(-20007, 'Cannot assign mechanic to a cancelled booking.');
    END IF;

    -- Check mechanic availability
    BEGIN
        SELECT status INTO v_mechanic_status
        FROM MECHANICS
        WHERE mechanic_id = p_mechanic_id;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20008, 'Mechanic not found.');
    END;

    IF v_mechanic_status != 'Available' THEN
        RAISE_APPLICATION_ERROR(-20009, 'Selected mechanic is currently busy.');
    END IF;

    -- Confirm booking
    UPDATE BOOKINGS
    SET status = 'Confirmed'
    WHERE booking_id = p_booking_id;

    -- Set mechanic status to Busy
    UPDATE MECHANICS
    SET status = 'Busy'
    WHERE mechanic_id = p_mechanic_id;

    -- Create Service Record
    INSERT INTO SERVICE_RECORDS (booking_id, vehicle_id, mechanic_id, status, service_charge)
    VALUES (p_booking_id, v_vehicle_id, p_mechanic_id, 'In Progress', p_service_charge)
    RETURNING record_id INTO p_record_id;

    COMMIT;
END;
/

-- 4. Complete Service (Mechanic completes check & details work)
CREATE OR REPLACE PROCEDURE sp_complete_service (
    p_record_id IN NUMBER,
    p_notes IN VARCHAR2
) AS
    v_record_status VARCHAR2(20);
BEGIN
    -- Get service record status
    BEGIN
        SELECT status INTO v_record_status
        FROM SERVICE_RECORDS
        WHERE record_id = p_record_id;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20010, 'Service record not found.');
    END;

    IF v_record_status = 'Completed' THEN
        RAISE_APPLICATION_ERROR(-20011, 'Service is already marked as completed.');
    END IF;

    -- Update Service Record status (Trigger trg_auto_invoice_on_service_complete will fire)
    UPDATE SERVICE_RECORDS
    SET status = 'Completed',
        notes = p_notes,
        service_date = SYSDATE
    WHERE record_id = p_record_id;

    COMMIT;
END;
/

-- 5. Process Payment
CREATE OR REPLACE PROCEDURE sp_process_payment (
    p_invoice_id IN NUMBER,
    p_payment_method IN VARCHAR2,
    p_amount IN NUMBER,
    p_payment_id OUT NUMBER
) AS
    v_invoice_total NUMBER(10, 2);
    v_pay_status VARCHAR2(20);
BEGIN
    -- Get invoice details
    BEGIN
        SELECT total_amount, payment_status INTO v_invoice_total, v_pay_status
        FROM INVOICES
        WHERE invoice_id = p_invoice_id;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20012, 'Invoice not found.');
    END;

    IF v_pay_status = 'Paid' THEN
        RAISE_APPLICATION_ERROR(-20013, 'This invoice is already paid.');
    END IF;

    -- Check if amount is correct
    IF p_amount < v_invoice_total THEN
        RAISE_APPLICATION_ERROR(-20014, 'Insufficient payment amount. Total due: ' || v_invoice_total);
    END IF;

    -- Insert Payment
    INSERT INTO PAYMENTS (invoice_id, payment_method, amount, status)
    VALUES (p_invoice_id, p_payment_method, p_amount, 'Success')
    RETURNING payment_id INTO p_payment_id;

    -- Update Invoice Status
    UPDATE INVOICES
    SET payment_status = 'Paid'
    WHERE invoice_id = p_invoice_id;

    COMMIT;
END;
/
