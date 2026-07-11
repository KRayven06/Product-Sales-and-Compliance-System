-- ComplyAI Database Schema for MySQL
-- Product Sales & Compliance System (DBMS Project)

CREATE DATABASE IF NOT EXISTS complyai_db;
USE complyai_db;

SET FOREIGN_KEY_CHECKS = 0;

-- Drop triggers if exist
DROP TRIGGER IF EXISTS trg_product_insert;
DROP TRIGGER IF EXISTS trg_product_update;
DROP TRIGGER IF EXISTS trg_sale_product_quantity;

-- Drop tables if exist to allow clean initialization
DROP TABLE IF EXISTS Audit_Log;
DROP TABLE IF EXISTS Analysis_History;
DROP TABLE IF EXISTS Violation;
DROP TABLE IF EXISTS Compliance_Report;
DROP TABLE IF EXISTS OCR_JOB;
DROP TABLE IF EXISTS Document;
DROP TABLE IF EXISTS RKMS_Rule_Evidence;
DROP TABLE IF EXISTS RKMS_Rule;
DROP TABLE IF EXISTS RKMS_Requirement;
DROP TABLE IF EXISTS RKMS_Clause;
DROP TABLE IF EXISTS RKMS_Section;
DROP TABLE IF EXISTS RKMS_Regulation_Version;
DROP TABLE IF EXISTS RKMS_Regulation;
DROP TABLE IF EXISTS Canonical_Field_Mapping;
DROP TABLE IF EXISTS Regulation_Draft;
DROP TABLE IF EXISTS RKMS_Domain;
DROP TABLE IF EXISTS Compliance_Rule;
DROP TABLE IF EXISTS Regulation;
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
    contains_alcohol BOOLEAN DEFAULT FALSE,
    contains_tobacco BOOLEAN DEFAULT FALSE,
    extended_compliance_data JSON,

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

-- 8. RKMS_Domain
CREATE TABLE RKMS_Domain (
    domain_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

-- 9. RKMS_Regulation
CREATE TABLE RKMS_Regulation (
    regulation_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    authority VARCHAR(255),
    domain_id INT NOT NULL,
    region_id INT NOT NULL,
    FOREIGN KEY (domain_id) REFERENCES RKMS_Domain(domain_id) ON DELETE CASCADE,
    FOREIGN KEY (region_id) REFERENCES Region(region_id) ON DELETE CASCADE
);

-- 9a. RKMS_Regulation_Version
CREATE TABLE RKMS_Regulation_Version (
    version_id INT AUTO_INCREMENT PRIMARY KEY,
    regulation_id INT NOT NULL,
    version_string VARCHAR(50) NOT NULL,
    publication_date DATE,
    effective_date DATE,
    status VARCHAR(50) DEFAULT 'ACTIVE',
    pdf_s3_url TEXT,
    document_hash VARCHAR(255),
    superseded_by INT,
    language VARCHAR(50) DEFAULT 'en',
    FOREIGN KEY (regulation_id) REFERENCES RKMS_Regulation(regulation_id) ON DELETE CASCADE,
    FOREIGN KEY (superseded_by) REFERENCES RKMS_Regulation_Version(version_id) ON DELETE SET NULL
);

-- 9b. RKMS_Section
CREATE TABLE RKMS_Section (
    section_id INT AUTO_INCREMENT PRIMARY KEY,
    version_id INT NOT NULL,
    section_number VARCHAR(50),
    title VARCHAR(255),
    raw_text TEXT,
    FOREIGN KEY (version_id) REFERENCES RKMS_Regulation_Version(version_id) ON DELETE CASCADE
);

-- 9c. RKMS_Clause
CREATE TABLE RKMS_Clause (
    clause_id INT AUTO_INCREMENT PRIMARY KEY,
    section_id INT NOT NULL,
    clause_number VARCHAR(50),
    raw_text TEXT,
    FOREIGN KEY (section_id) REFERENCES RKMS_Section(section_id) ON DELETE CASCADE
);

-- 9d. RKMS_Requirement
CREATE TABLE RKMS_Requirement (
    req_id INT AUTO_INCREMENT PRIMARY KEY,
    clause_id INT NOT NULL,
    description TEXT,
    FOREIGN KEY (clause_id) REFERENCES RKMS_Clause(clause_id) ON DELETE CASCADE
);

-- 9e. RKMS_Rule
CREATE TABLE RKMS_Rule (
    rule_id INT AUTO_INCREMENT PRIMARY KEY,
    req_id INT NOT NULL,
    rule_name VARCHAR(255),
    description TEXT,
    expected_field VARCHAR(100),
    validation_type VARCHAR(50),
    expected_value TEXT,
    severity VARCHAR(50),
    weight INT DEFAULT 10,
    recommendation TEXT,
    status VARCHAR(50) DEFAULT 'ACTIVE',
    FOREIGN KEY (req_id) REFERENCES RKMS_Requirement(req_id) ON DELETE CASCADE
);

-- 9f. RKMS_Rule_Evidence
CREATE TABLE RKMS_Rule_Evidence (
    evidence_id INT AUTO_INCREMENT PRIMARY KEY,
    rule_id INT NOT NULL,
    document_type_needed VARCHAR(100),
    FOREIGN KEY (rule_id) REFERENCES RKMS_Rule(rule_id) ON DELETE CASCADE
);

-- 9g. Canonical_Field_Mapping
CREATE TABLE Canonical_Field_Mapping (
    mapping_id INT AUTO_INCREMENT PRIMARY KEY,
    raw_textract_key VARCHAR(255) NOT NULL,
    canonical_field VARCHAR(255) NOT NULL,
    domain_id INT NOT NULL,
    FOREIGN KEY (domain_id) REFERENCES RKMS_Domain(domain_id) ON DELETE CASCADE
);

-- 9h. Regulation_Draft
CREATE TABLE Regulation_Draft (
    draft_id INT AUTO_INCREMENT PRIMARY KEY,
    domain_id INT NOT NULL,
    region_id INT NOT NULL,
    regulation_name VARCHAR(255),
    version_string VARCHAR(50),
    pdf_s3_url TEXT,
    extracted_json JSON,
    status VARCHAR(50) DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (domain_id) REFERENCES RKMS_Domain(domain_id) ON DELETE CASCADE,
    FOREIGN KEY (region_id) REFERENCES Region(region_id) ON DELETE CASCADE
);

-- 10. Document
CREATE TABLE Document (
    document_id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NULL,
    document_type VARCHAR(100),
    original_filename VARCHAR(255),
    mime_type VARCHAR(100),
    file_size INT,
    s3_bucket VARCHAR(255),
    s3_key VARCHAR(255),
    s3_url TEXT,
    uploaded_by INT NULL,
    status ENUM('UPLOADING', 'UPLOADED', 'PENDING_EXTRACTION', 'OCR_IN_PROGRESS', 'OCR_COMPLETED', 'NORMALIZED', 'VALIDATED', 'COMPLIANCE_ANALYZED', 'FAILED') DEFAULT 'UPLOADED',
    
    -- OCR Tracking
    ocr_status ENUM('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'FAILED') DEFAULT 'NOT_STARTED',
    raw_ocr_s3_key VARCHAR(255) NULL,
    page_count INT DEFAULT 0,
    blocks_count INT DEFAULT 0,
    tables_count INT DEFAULT 0,
    forms_count INT DEFAULT 0,
    words_count INT DEFAULT 0,
    confidence_average DECIMAL(5,2) NULL,
    textract_job_id VARCHAR(255),
    
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_doc_prod FOREIGN KEY (product_id) REFERENCES Product(product_id) ON DELETE CASCADE
);

-- 10a. OCR_JOB
CREATE TABLE OCR_JOB (
    job_id INT AUTO_INCREMENT PRIMARY KEY,
    document_id INT NOT NULL,
    status ENUM('PENDING', 'RUNNING', 'COMPLETED', 'FAILED') DEFAULT 'PENDING',
    started_at TIMESTAMP NULL,
    finished_at TIMESTAMP NULL,
    duration INT NULL,
    error_message TEXT,
    textract_job_id VARCHAR(255),
    pages_processed INT DEFAULT 0,
    retry_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ocr_job_doc FOREIGN KEY (document_id) REFERENCES Document(document_id) ON DELETE CASCADE
);

-- 11. Compliance_Report
CREATE TABLE Compliance_Report (
    report_id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    score DECIMAL(5,2),
    status ENUM('COMPLIANT', 'NON_COMPLIANT', 'PARTIALLY_COMPLIANT', 'PENDING') NOT NULL DEFAULT 'PENDING',
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_cr_prod FOREIGN KEY (product_id) REFERENCES Product(product_id) ON DELETE CASCADE
);

-- 12. Violation
CREATE TABLE Violation (
    violation_id INT AUTO_INCREMENT PRIMARY KEY,
    report_id INT NOT NULL,
    rule_id INT NOT NULL,
    reason TEXT,
    missing_evidence TEXT,
    CONSTRAINT fk_v_report FOREIGN KEY (report_id) REFERENCES Compliance_Report(report_id) ON DELETE CASCADE,
    CONSTRAINT fk_v_rule FOREIGN KEY (rule_id) REFERENCES RKMS_Rule(rule_id) ON DELETE CASCADE
);

-- 13. Analysis_History
CREATE TABLE Analysis_History (
    history_id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    report_id INT,
    status VARCHAR(50),
    score DECIMAL(5,2),
    rules_evaluated INT,
    violations_found INT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    changes_summary JSON,
    CONSTRAINT fk_ah_product FOREIGN KEY (product_id) REFERENCES Product(product_id) ON DELETE CASCADE,
    CONSTRAINT fk_ah_report FOREIGN KEY (report_id) REFERENCES Compliance_Report(report_id) ON DELETE CASCADE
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

SET FOREIGN_KEY_CHECKS = 1;
