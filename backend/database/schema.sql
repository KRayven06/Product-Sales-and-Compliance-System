-- ComplyAI Database Schema for MySQL
-- Product Sales & Compliance System (DBMS Project)

CREATE DATABASE IF NOT EXISTS complyai_db;
USE complyai_db;

-- Drop triggers if exist
DROP TRIGGER IF EXISTS trg_product_insert;
DROP TRIGGER IF EXISTS trg_product_update;
DROP TRIGGER IF EXISTS trg_sale_product_quantity;

-- Drop tables if exist to allow clean initialization
DROP TABLE IF EXISTS Audit_Log;
DROP TABLE IF EXISTS Compliance_Detail;
DROP TABLE IF EXISTS Compliance_Regulation;
DROP TABLE IF EXISTS Sale_Product;
DROP TABLE IF EXISTS Sale;
DROP TABLE IF EXISTS Product;
DROP TABLE IF EXISTS General_User;
DROP TABLE IF EXISTS Administrator;
DROP TABLE IF EXISTS Users;
DROP TABLE IF EXISTS Region;

-- 1. Region
CREATE TABLE Region (
    region_id INT AUTO_INCREMENT PRIMARY KEY,
    region_name VARCHAR(100) NOT NULL UNIQUE
);

-- 2. Users (Supertype)
CREATE TABLE Users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('Admin', 'User') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Administrator (Subtype)
CREATE TABLE Administrator (
    admin_id INT PRIMARY KEY,
    department VARCHAR(100),
    FOREIGN KEY (admin_id) REFERENCES Users(user_id) ON DELETE CASCADE
);

-- 4. General_User (Subtype)
CREATE TABLE General_User (
    general_user_id INT PRIMARY KEY,
    company_name VARCHAR(100),
    FOREIGN KEY (general_user_id) REFERENCES Users(user_id) ON DELETE CASCADE
);

-- 5. Product
CREATE TABLE Product (
    product_id INT AUTO_INCREMENT PRIMARY KEY,
    product_name VARCHAR(100) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    expiry_date DATE,
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
    region_id INT,
    
    -- New Compliance Boolean Fields
    has_expiry_date BOOLEAN DEFAULT FALSE,
    has_user_consent BOOLEAN DEFAULT FALSE,
    stores_personal_data BOOLEAN DEFAULT FALSE,
    has_return_policy BOOLEAN DEFAULT FALSE,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (region_id) REFERENCES Region(region_id) ON DELETE SET NULL
);

-- 6. Sale
CREATE TABLE Sale (
    sale_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL CHECK (total_amount > 0),
    sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    region_id INT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE RESTRICT,
    FOREIGN KEY (region_id) REFERENCES Region(region_id) ON DELETE RESTRICT
);

-- 7. Sale_Product (Many-to-Many resolution)
CREATE TABLE Sale_Product (
    sale_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10, 2) NOT NULL CHECK (unit_price >= 0),
    PRIMARY KEY (sale_id, product_id),
    FOREIGN KEY (sale_id) REFERENCES Sale(sale_id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES Product(product_id) ON DELETE RESTRICT
);

-- 8. Compliance_Regulation
CREATE TABLE Compliance_Regulation (
    regulation_id INT AUTO_INCREMENT PRIMARY KEY,
    regulation_name VARCHAR(255) NOT NULL,
    description TEXT,
    region_id INT NOT NULL,
    FOREIGN KEY (region_id) REFERENCES Region(region_id) ON DELETE CASCADE
);

-- 8.5 Compliance_Rule
CREATE TABLE Compliance_Rule (
    rule_id INT AUTO_INCREMENT PRIMARY KEY,
    regulation_id INT NOT NULL,
    rule_name VARCHAR(255) NOT NULL,
    condition_type VARCHAR(50) NOT NULL,
    condition_value VARCHAR(255),
    severity VARCHAR(50),
    description TEXT,
    FOREIGN KEY (regulation_id) REFERENCES Compliance_Regulation(regulation_id) ON DELETE CASCADE
);

-- 9. Compliance_Detail
CREATE TABLE Compliance_Detail (
    compliance_id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    regulation_id INT NOT NULL,
    rule_id INT,
    status ENUM('COMPLIANT', 'NON_COMPLIANT', 'PENDING') NOT NULL DEFAULT 'PENDING',
    check_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY (product_id) REFERENCES Product(product_id) ON DELETE CASCADE,
    FOREIGN KEY (regulation_id) REFERENCES Compliance_Regulation(regulation_id) ON DELETE CASCADE,
    FOREIGN KEY (rule_id) REFERENCES Compliance_Rule(rule_id) ON DELETE CASCADE
);

-- 10. Audit_Log
CREATE TABLE Audit_Log (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    action_type VARCHAR(50) NOT NULL,
    table_name VARCHAR(50) NOT NULL,
    record_id INT NOT NULL,
    action_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    details TEXT
);

-- VIEW
CREATE OR REPLACE VIEW compliant_products AS
SELECT DISTINCT product_name 
FROM Product 
WHERE product_id IN (
    SELECT product_id 
    FROM Compliance_Detail 
    WHERE status = 'COMPLIANT'
);

-- TRIGGERS

-- Trigger 1: Log product insertion & Evaluate Compliance Dynamically
DELIMITER //
CREATE TRIGGER trg_product_compliance
AFTER INSERT ON Product
FOR EACH ROW
BEGIN
    DECLARE done INT DEFAULT FALSE;
    DECLARE v_reg_id INT;
    DECLARE v_rule_id INT;
    DECLARE v_rule_name VARCHAR(255);
    DECLARE v_cond_type VARCHAR(50);
    DECLARE v_cond_value VARCHAR(255);
    
    -- Cursor to fetch rules for the region the product belongs to
    DECLARE cur CURSOR FOR 
        SELECT r.regulation_id, r.rule_id, r.rule_name, r.condition_type, r.condition_value 
        FROM Compliance_Rule r
        JOIN Compliance_Regulation cr ON r.regulation_id = cr.regulation_id
        WHERE cr.region_id = NEW.region_id;

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

    -- Audit Log existing functionality
    INSERT INTO Audit_Log (action_type, table_name, record_id, details)
    VALUES ('INSERT', 'Product', NEW.product_id, CONCAT('Added product: ', NEW.product_name));

    -- If no region assigned, we cannot enforce regional compliance
    IF NEW.region_id IS NOT NULL THEN
        OPEN cur;
        read_loop: LOOP
            FETCH cur INTO v_reg_id, v_rule_id, v_rule_name, v_cond_type, v_cond_value;
            IF done THEN
                LEAVE read_loop;
            END IF;

            -- Dynamic DBMS Rule Evaluation Engine
            IF v_cond_type = 'category' THEN
                IF NEW.category = v_cond_value AND v_cond_value = 'Food' AND NEW.has_expiry_date = FALSE THEN
                    INSERT INTO Compliance_Detail (product_id, regulation_id, rule_id, status, notes)
                    VALUES (NEW.product_id, v_reg_id, v_rule_id, 'NON_COMPLIANT', CONCAT('Violated rule: ', v_rule_name, ' (Missing Expiry Date)'));
                ELSEIF NEW.category = v_cond_value AND v_cond_value = 'Food' AND NEW.has_expiry_date = TRUE THEN
                    INSERT INTO Compliance_Detail (product_id, regulation_id, rule_id, status, notes)
                    VALUES (NEW.product_id, v_reg_id, v_rule_id, 'COMPLIANT', CONCAT('Passed rule: ', v_rule_name));
                ELSEIF NEW.category = v_cond_value AND v_cond_value = 'Software' AND NEW.stores_personal_data = TRUE AND NEW.has_user_consent = FALSE THEN
                    INSERT INTO Compliance_Detail (product_id, regulation_id, rule_id, status, notes)
                    VALUES (NEW.product_id, v_reg_id, v_rule_id, 'NON_COMPLIANT', CONCAT('Violated GDPR/Privacy rule: ', v_rule_name));
                ELSEIF NEW.category = v_cond_value AND v_cond_value = 'Software' AND NEW.stores_personal_data = TRUE AND NEW.has_user_consent = TRUE THEN
                    INSERT INTO Compliance_Detail (product_id, regulation_id, rule_id, status, notes)
                    VALUES (NEW.product_id, v_reg_id, v_rule_id, 'COMPLIANT', CONCAT('Passed privacy rule: ', v_rule_name));
                ELSEIF NEW.category = v_cond_value AND v_cond_value = 'Healthcare' THEN
                    INSERT INTO Compliance_Detail (product_id, regulation_id, rule_id, status, notes)
                    VALUES (NEW.product_id, v_reg_id, v_rule_id, 'PENDING', CONCAT('Requires manual FDA approval for rule: ', v_rule_name));
                ELSEIF NEW.category = v_cond_value THEN
                    INSERT INTO Compliance_Detail (product_id, regulation_id, rule_id, status, notes)
                    VALUES (NEW.product_id, v_reg_id, v_rule_id, 'COMPLIANT', CONCAT('Category approved for rule: ', v_rule_name));
                END IF;
            ELSEIF v_cond_type = 'price_limit' THEN
                IF NEW.price > CAST(v_cond_value AS DECIMAL) THEN
                    INSERT INTO Compliance_Detail (product_id, regulation_id, rule_id, status, notes)
                    VALUES (NEW.product_id, v_reg_id, v_rule_id, 'NON_COMPLIANT', CONCAT('Violated rule: ', v_rule_name, ' (Exceeds Price)'));
                ELSE
                    INSERT INTO Compliance_Detail (product_id, regulation_id, rule_id, status, notes)
                    VALUES (NEW.product_id, v_reg_id, v_rule_id, 'COMPLIANT', CONCAT('Passed rule: ', v_rule_name));
                END IF;
            END IF;
        END LOOP;
        CLOSE cur;
    END IF;
END //
DELIMITER ;

-- Trigger 2: Log product update
DELIMITER //
CREATE TRIGGER trg_product_update
AFTER UPDATE ON Product
FOR EACH ROW
BEGIN
    INSERT INTO Audit_Log (action_type, table_name, record_id, details)
    VALUES ('UPDATE', 'Product', NEW.product_id, CONCAT('Updated product: ', OLD.product_name, ' to ', NEW.product_name));
END //
DELIMITER ;

-- Trigger 3: Prevent negative quantity in Sale
DELIMITER //
CREATE TRIGGER trg_sale_product_quantity
BEFORE INSERT ON Sale_Product
FOR EACH ROW
BEGIN
    IF NEW.quantity <= 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Quantity must be greater than zero.';
    END IF;
END //
DELIMITER ;
