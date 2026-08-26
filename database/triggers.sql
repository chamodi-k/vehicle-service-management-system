-- Vehicle Service Management System - Triggers (PL/SQL)

-- 1. Trigger to update stock on spare parts usage & set price_at_usage automatically
CREATE OR REPLACE TRIGGER trg_update_stock_on_parts_usage
BEFORE INSERT ON SERVICE_PARTS_USAGE
FOR EACH ROW
DECLARE
    v_stock NUMBER;
    v_part_name VARCHAR2(100);
    v_selling_price NUMBER(10, 2);
BEGIN
    -- Fetch the spare part stock, name, and current selling price
    SELECT stock_quantity, name, selling_price 
    INTO v_stock, v_part_name, v_selling_price
    FROM SPARE_PARTS
    WHERE part_id = :NEW.part_id;
    
    -- Check if stock is sufficient
    IF v_stock < :NEW.quantity THEN
        RAISE_APPLICATION_ERROR(-20001, 'Insufficient stock for part: ' || v_part_name || '. Available: ' || v_stock || ', Requested: ' || :NEW.quantity);
    END IF;
    
    -- Automatically populate the price_at_usage from SPARE_PARTS.selling_price
    :NEW.price_at_usage := v_selling_price;
    
    -- Update the stock in SPARE_PARTS
    UPDATE SPARE_PARTS
    SET stock_quantity = stock_quantity - :NEW.quantity
    WHERE part_id = :NEW.part_id;
END;
/

-- 2. Trigger to auto-generate Invoice when a service record is marked 'Completed'
CREATE OR REPLACE TRIGGER trg_auto_invoice_on_service_complete
AFTER UPDATE OF status ON SERVICE_RECORDS
FOR EACH ROW
WHEN (NEW.status = 'Completed' AND OLD.status != 'Completed')
DECLARE
    v_parts_charge NUMBER(10, 2) := 0.00;
    v_total_amount NUMBER(10, 2) := 0.00;
BEGIN
    -- Calculate total charges of spare parts used in this service record
    SELECT NVL(SUM(quantity * price_at_usage), 0)
    INTO v_parts_charge
    FROM SERVICE_PARTS_USAGE
    WHERE record_id = :NEW.record_id;
    
    -- Total is service charge (flat fee) + parts cost
    v_total_amount := :NEW.service_charge + v_parts_charge;
    
    -- Insert the auto-calculated invoice
    INSERT INTO INVOICES (
        record_id, 
        service_charge, 
        parts_charge, 
        total_amount, 
        payment_status
    ) VALUES (
        :NEW.record_id, 
        :NEW.service_charge, 
        v_parts_charge, 
        v_total_amount, 
        'Pending'
    );
    
    -- Release the assigned mechanic so they become Available again
    UPDATE MECHANICS
    SET status = 'Available'
    WHERE mechanic_id = :NEW.mechanic_id;
END;
/
