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
DROP TABLE IF EXISTS Compliance_Rule;
DROP TABLE IF EXISTS Legal_Knowledge;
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
    uses_ai_decision_making BOOLEAN DEFAULT FALSE,
    tracks_user_behavior BOOLEAN DEFAULT FALSE,
    shared_with_third_parties BOOLEAN DEFAULT FALSE,
    collects_location BOOLEAN DEFAULT FALSE,
    has_privacy_policy BOOLEAN DEFAULT FALSE,
    uses_biometrics BOOLEAN DEFAULT FALSE,
    automated_decision_making BOOLEAN DEFAULT FALSE,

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

-- 8. Legal_Knowledge
CREATE TABLE Legal_Knowledge (
    law_id INT AUTO_INCREMENT PRIMARY KEY,
    law_name VARCHAR(255) NOT NULL,
    region VARCHAR(100) NOT NULL,
    article VARCHAR(100),
    topic VARCHAR(255),
    requirement TEXT,
    violation_conditions JSON,
    severity VARCHAR(50),
    engineering_fix TEXT,
    citation TEXT
);

-- 9. Compliance_Rule
CREATE TABLE Compliance_Rule (
    rule_id INT AUTO_INCREMENT PRIMARY KEY,
    law_id INT NOT NULL,
    condition_expression TEXT,
    severity VARCHAR(50),
    description TEXT,
    FOREIGN KEY (law_id) REFERENCES Legal_Knowledge(law_id) ON DELETE CASCADE
);

-- 10. Compliance_Detail
CREATE TABLE Compliance_Detail (
    compliance_id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    rule_id INT NOT NULL,
    status ENUM('COMPLIANT', 'NON_COMPLIANT', 'PENDING') NOT NULL DEFAULT 'PENDING',
    check_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    analyst_findings TEXT,
    critic_validation TEXT,
    judge_verdict TEXT,
    confidence_score DECIMAL(5,2),
    FOREIGN KEY (product_id) REFERENCES Product(product_id) ON DELETE CASCADE,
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

-- Trigger 1: Log product insertion
DELIMITER //
CREATE TRIGGER trg_product_insertion
AFTER INSERT ON Product
FOR EACH ROW
BEGIN
    -- Audit Log existing functionality
    INSERT INTO Audit_Log (action_type, table_name, record_id, details)
    VALUES ('INSERT', 'Product', NEW.product_id, CONCAT('Added product: ', NEW.product_name));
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
