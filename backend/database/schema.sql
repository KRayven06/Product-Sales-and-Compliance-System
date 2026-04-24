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
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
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

-- 9. Compliance_Detail
CREATE TABLE Compliance_Detail (
    compliance_id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    regulation_id INT NOT NULL,
    status ENUM('COMPLIANT', 'NON_COMPLIANT', 'PENDING') NOT NULL DEFAULT 'PENDING',
    check_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY (product_id) REFERENCES Product(product_id) ON DELETE CASCADE,
    FOREIGN KEY (regulation_id) REFERENCES Compliance_Regulation(regulation_id) ON DELETE CASCADE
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
CREATE TRIGGER trg_product_insert
AFTER INSERT ON Product
FOR EACH ROW
BEGIN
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
