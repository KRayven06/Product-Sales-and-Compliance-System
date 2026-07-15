-- Aegis Compliance Database Schema for MySQL
-- Aegis Compliance (DBMS Project)

DROP DATABASE IF EXISTS complyai_db;
CREATE DATABASE IF NOT EXISTS aegis_compliance_db;
USE aegis_compliance_db;

SET FOREIGN_KEY_CHECKS = 0;

-- Drop triggers if exist
DROP TRIGGER IF EXISTS trg_product_insert;
DROP TRIGGER IF EXISTS trg_product_update;
DROP TRIGGER IF EXISTS trg_sale_product_quantity;

DROP TABLE IF EXISTS RULE_EXECUTION_LOG;
DROP TABLE IF EXISTS COMPLIANCE_EVALUATION_TRACE;
DROP TABLE IF EXISTS OCR_EVALUATION_TRACE;
DROP TABLE IF EXISTS REGULATION_MATCHING_TRACE;
DROP TABLE IF EXISTS RKMS_TEST_CASE;
DROP TABLE IF EXISTS RKMS_REFERENCE_DATASET;

DROP TABLE IF EXISTS COMPLIANCE_CASE_ATTACHMENT;
DROP TABLE IF EXISTS COMPLIANCE_CASE_COMMENT;
DROP TABLE IF EXISTS COMPLIANCE_CASE_HISTORY;
DROP TABLE IF EXISTS COMPLIANCE_CASE;
DROP TABLE IF EXISTS Audit_Log;
DROP TABLE IF EXISTS Analysis_History;
DROP TABLE IF EXISTS Violation;
DROP TABLE IF EXISTS Compliance_Report;
DROP TABLE IF EXISTS DOCUMENT_STATUS_HISTORY;
DROP TABLE IF EXISTS RKMS_DOCUMENT_AUTHENTICITY_SIGNAL;
DROP TABLE IF EXISTS RKMS_AUTHENTICITY_MARKER;
DROP TABLE IF EXISTS RKMS_CONFIGURATION;
DROP TABLE IF EXISTS RKMS_Domain_Document_Type;
DROP TABLE IF EXISTS DOCUMENT_TYPE;
DROP TABLE IF EXISTS OCR_JOB;
DROP TABLE IF EXISTS DOCUMENT_METADATA;
DROP TABLE IF EXISTS Document;
DROP TABLE IF EXISTS Regulation_Draft;
DROP TABLE IF EXISTS RKMS_Canonical_Alias;
DROP TABLE IF EXISTS RKMS_RULE_PRECONDITION;
DROP TABLE IF EXISTS RKMS_RULE_DEPENDENCY;
DROP TABLE IF EXISTS RKMS_RULE_EXPECTATION;
DROP TABLE IF EXISTS RKMS_Rule_Evidence;
DROP TABLE IF EXISTS RKMS_Rule;
DROP TABLE IF EXISTS RKMS_Requirement;
DROP TABLE IF EXISTS RKMS_Clause;
DROP TABLE IF EXISTS RKMS_Section;
DROP TABLE IF EXISTS RKMS_REGULATION_APPLICABILITY;
DROP TABLE IF EXISTS RKMS_Regulation_Version;
DROP TABLE IF EXISTS RKMS_Regulation;
DROP TABLE IF EXISTS RKMS_Authority;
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

    owner_id INT DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (region_id) REFERENCES Region(region_id) ON DELETE SET NULL,
    FOREIGN KEY (owner_id) REFERENCES Users(user_id) ON DELETE CASCADE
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

-- 8a. RKMS_Authority
CREATE TABLE RKMS_Authority (
    authority_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    country VARCHAR(100),
    region_id INT NOT NULL,
    domain_id INT NOT NULL,
    FOREIGN KEY (region_id) REFERENCES Region(region_id) ON DELETE CASCADE,
    FOREIGN KEY (domain_id) REFERENCES RKMS_Domain(domain_id) ON DELETE CASCADE
);

-- 9. RKMS_Regulation
CREATE TABLE RKMS_Regulation (
    regulation_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    regulation_code VARCHAR(100),
    official_source_url TEXT,
    authority_id INT,
    domain_id INT NOT NULL,
    region_id INT NOT NULL,
    FOREIGN KEY (authority_id) REFERENCES RKMS_Authority(authority_id) ON DELETE SET NULL,
    FOREIGN KEY (domain_id) REFERENCES RKMS_Domain(domain_id) ON DELETE CASCADE,
    FOREIGN KEY (region_id) REFERENCES Region(region_id) ON DELETE CASCADE
);

-- 9_ext. RKMS_REGULATION_APPLICABILITY
CREATE TABLE RKMS_REGULATION_APPLICABILITY (
    applicability_id INT AUTO_INCREMENT PRIMARY KEY,
    regulation_id INT NOT NULL,
    field VARCHAR(100) NOT NULL,
    operator VARCHAR(50) NOT NULL,
    expected_value VARCHAR(255) NOT NULL,
    is_mandatory BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (regulation_id) REFERENCES RKMS_Regulation(regulation_id) ON DELETE CASCADE
);

-- 9a. RKMS_Regulation_Version
CREATE TABLE RKMS_Regulation_Version (
    version_id INT AUTO_INCREMENT PRIMARY KEY,
    regulation_id INT NOT NULL,
    version_string VARCHAR(50) NOT NULL,
    publication_date DATE,
    effective_date DATE,
    expiry_date DATE,
    status ENUM('DRAFT', 'ACTIVE', 'DEPRECATED', 'SUPERSEDED') DEFAULT 'DRAFT',
    pdf_s3_url TEXT,
    pdf_sha256_hash VARCHAR(255),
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
    rule_version VARCHAR(50) DEFAULT '1.0',
    status VARCHAR(50) DEFAULT 'ACTIVE',
    FOREIGN KEY (req_id) REFERENCES RKMS_Requirement(req_id) ON DELETE CASCADE
);

-- 9f. RKMS_Rule_Evidence
CREATE TABLE RKMS_Rule_Evidence (
    evidence_id INT AUTO_INCREMENT PRIMARY KEY,
    rule_id INT NOT NULL,
    type_id INT NOT NULL,
    FOREIGN KEY (rule_id) REFERENCES RKMS_Rule(rule_id) ON DELETE CASCADE,
    FOREIGN KEY (type_id) REFERENCES DOCUMENT_TYPE(type_id) ON DELETE CASCADE
);

-- 9f2. RKMS_RULE_EXPECTATION
CREATE TABLE RKMS_RULE_EXPECTATION (
    expectation_id INT AUTO_INCREMENT PRIMARY KEY,
    rule_id INT NOT NULL,
    expected_value VARCHAR(255) NOT NULL,
    is_mandatory BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (rule_id) REFERENCES RKMS_Rule(rule_id) ON DELETE CASCADE
);

-- 9f3. RKMS_RULE_PRECONDITION
CREATE TABLE RKMS_RULE_PRECONDITION (
    precondition_id INT AUTO_INCREMENT PRIMARY KEY,
    rule_id INT NOT NULL,
    field VARCHAR(100) NOT NULL,
    operator VARCHAR(50) NOT NULL,
    expected_value VARCHAR(255) NOT NULL,
    FOREIGN KEY (rule_id) REFERENCES RKMS_Rule(rule_id) ON DELETE CASCADE
);

-- 9f4. RKMS_RULE_DEPENDENCY
CREATE TABLE RKMS_RULE_DEPENDENCY (
    dependency_id INT AUTO_INCREMENT PRIMARY KEY,
    rule_id INT NOT NULL,
    depends_on_rule_id INT NOT NULL,
    FOREIGN KEY (rule_id) REFERENCES RKMS_Rule(rule_id) ON DELETE CASCADE,
    FOREIGN KEY (depends_on_rule_id) REFERENCES RKMS_Rule(rule_id) ON DELETE CASCADE
);

-- 9g. RKMS_Canonical_Alias
CREATE TABLE RKMS_Canonical_Alias (
    alias_id INT AUTO_INCREMENT PRIMARY KEY,
    alias_name VARCHAR(255) NOT NULL,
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

-- 10. DOCUMENT_TYPE
CREATE TABLE DOCUMENT_TYPE (
    type_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    region_id INT NULL,
    FOREIGN KEY (region_id) REFERENCES Region(region_id) ON DELETE SET NULL
);

-- 10_link. RKMS_Domain_Document_Type
CREATE TABLE RKMS_Domain_Document_Type (
    domain_id INT NOT NULL,
    type_id INT NOT NULL,
    is_mandatory BOOLEAN DEFAULT FALSE,
    PRIMARY KEY(domain_id, type_id),
    FOREIGN KEY (domain_id) REFERENCES RKMS_Domain(domain_id) ON DELETE CASCADE,
    FOREIGN KEY (type_id) REFERENCES DOCUMENT_TYPE(type_id) ON DELETE CASCADE
);

-- 10_config. RKMS_CONFIGURATION
CREATE TABLE RKMS_CONFIGURATION (
    config_key VARCHAR(100) PRIMARY KEY,
    config_value VARCHAR(255) NOT NULL,
    description TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 10_auth1. RKMS_AUTHENTICITY_MARKER
CREATE TABLE RKMS_AUTHENTICITY_MARKER (
    marker_id INT AUTO_INCREMENT PRIMARY KEY,
    marker_name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT
);

-- 10_auth2. RKMS_DOCUMENT_AUTHENTICITY_SIGNAL
CREATE TABLE RKMS_DOCUMENT_AUTHENTICITY_SIGNAL (
    signal_id INT AUTO_INCREMENT PRIMARY KEY,
    type_id INT NOT NULL,
    marker_id INT NOT NULL,
    trust_bonus INT NOT NULL DEFAULT 0,
    detection_method VARCHAR(50) NOT NULL DEFAULT 'KEYWORD',
    detection_pattern VARCHAR(255),
    notes TEXT,
    FOREIGN KEY (type_id) REFERENCES DOCUMENT_TYPE(type_id) ON DELETE CASCADE,
    FOREIGN KEY (marker_id) REFERENCES RKMS_AUTHENTICITY_MARKER(marker_id) ON DELETE CASCADE
);

-- 10a. Document
CREATE TABLE Document (
    document_id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NULL,
    document_type VARCHAR(100),
    original_filename VARCHAR(255),
    stored_filename VARCHAR(255),
    mime_type VARCHAR(100),
    file_extension VARCHAR(50),
    file_size INT,
    sha256_hash VARCHAR(255),
    s3_bucket VARCHAR(255),
    s3_key VARCHAR(255),
    s3_url TEXT,
    storage_provider VARCHAR(100) DEFAULT 'AWS S3',
    storage_region VARCHAR(100),
    document_version INT DEFAULT 1,
    uploaded_by INT NULL,
    status ENUM('UPLOADING', 'UPLOADED', 'OCR_PENDING', 'OCR_RUNNING', 'OCR_COMPLETED', 'NORMALIZED', 'READY_FOR_COMPLIANCE', 'COMPLIANCE_RUNNING', 'COMPLIANCE_COMPLETED', 'ARCHIVED', 'FAILED') DEFAULT 'UPLOADED',
    
    -- Status Tracking
    ocr_status ENUM('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'FAILED') DEFAULT 'NOT_STARTED',
    compliance_status ENUM('PENDING', 'RUNNING', 'COMPLETED', 'FAILED') DEFAULT 'PENDING',
    
    -- OCR Metadata
    raw_ocr_s3_key VARCHAR(255) NULL,
    canonical_json_s3_key VARCHAR(255) NULL,
    page_count INT DEFAULT 0,
    words_count INT DEFAULT 0,
    line_count INT DEFAULT 0,
    blocks_count INT DEFAULT 0,
    tables_count INT DEFAULT 0,
    forms_count INT DEFAULT 0,
    confidence_average DECIMAL(5,2) NULL,
    textract_job_id VARCHAR(255),
    
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_doc_prod FOREIGN KEY (product_id) REFERENCES Product(product_id) ON DELETE CASCADE
);

-- 10_ext. DOCUMENT_METADATA
CREATE TABLE DOCUMENT_METADATA (
    metadata_id INT AUTO_INCREMENT PRIMARY KEY,
    document_id INT NOT NULL,
    issue_date DATE NULL,
    expiry_date DATE NULL,
    effective_date DATE NULL,
    version VARCHAR(50) NULL,
    issuer VARCHAR(255) NULL,
    authority VARCHAR(255) NULL,
    FOREIGN KEY (document_id) REFERENCES Document(document_id) ON DELETE CASCADE
);

-- 10b. DOCUMENT_STATUS_HISTORY
CREATE TABLE DOCUMENT_STATUS_HISTORY (
    history_id INT AUTO_INCREMENT PRIMARY KEY,
    document_id INT NOT NULL,
    old_status VARCHAR(50),
    new_status VARCHAR(50) NOT NULL,
    changed_by INT NULL,
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reason TEXT,
    CONSTRAINT fk_history_doc FOREIGN KEY (document_id) REFERENCES Document(document_id) ON DELETE CASCADE
);

-- 10c. OCR_JOB
CREATE TABLE OCR_JOB (
    job_id INT AUTO_INCREMENT PRIMARY KEY,
    document_id INT NOT NULL,
    status ENUM('PENDING', 'RUNNING', 'COMPLETED', 'FAILED') DEFAULT 'PENDING',
    started_at TIMESTAMP NULL,
    finished_at TIMESTAMP NULL,
    duration_ms INT NULL,
    engine VARCHAR(100) DEFAULT 'AWS Textract',
    engine_version VARCHAR(50) DEFAULT '1.0',
    pages_processed INT DEFAULT 0,
    blocks_processed INT DEFAULT 0,
    confidence_average DECIMAL(5,2) NULL,
    aws_request_id VARCHAR(255),
    error_message TEXT,
    textract_job_id VARCHAR(255),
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

-- 14. COMPLIANCE_CASE
CREATE TABLE COMPLIANCE_CASE (
    case_id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    report_id INT NOT NULL,
    regulation_version_id INT NOT NULL,
    rule_id INT NOT NULL,
    document_id INT,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    severity VARCHAR(50),
    priority VARCHAR(50) DEFAULT 'MEDIUM',
    status ENUM('OPEN', 'IN_PROGRESS', 'PENDING_REVIEW', 'RESOLVED', 'CLOSED', 'REJECTED') DEFAULT 'OPEN',
    owner_id INT,
    due_date DATE,
    resolution_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    closed_at TIMESTAMP NULL,
    CONSTRAINT fk_cc_prod FOREIGN KEY (product_id) REFERENCES Product(product_id) ON DELETE CASCADE,
    CONSTRAINT fk_cc_report FOREIGN KEY (report_id) REFERENCES Compliance_Report(report_id) ON DELETE CASCADE,
    CONSTRAINT fk_cc_version FOREIGN KEY (regulation_version_id) REFERENCES RKMS_Regulation_Version(version_id) ON DELETE CASCADE,
    CONSTRAINT fk_cc_rule FOREIGN KEY (rule_id) REFERENCES RKMS_Rule(rule_id) ON DELETE CASCADE,
    CONSTRAINT fk_cc_doc FOREIGN KEY (document_id) REFERENCES Document(document_id) ON DELETE SET NULL,
    CONSTRAINT fk_cc_owner FOREIGN KEY (owner_id) REFERENCES Users(user_id) ON DELETE SET NULL
);

-- 15. COMPLIANCE_CASE_HISTORY
CREATE TABLE COMPLIANCE_CASE_HISTORY (
    history_id INT AUTO_INCREMENT PRIMARY KEY,
    case_id INT NOT NULL,
    old_status VARCHAR(50),
    new_status VARCHAR(50) NOT NULL,
    changed_by INT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reason TEXT,
    CONSTRAINT fk_cch_case FOREIGN KEY (case_id) REFERENCES COMPLIANCE_CASE(case_id) ON DELETE CASCADE,
    CONSTRAINT fk_cch_user FOREIGN KEY (changed_by) REFERENCES Users(user_id) ON DELETE SET NULL
);

-- 16. COMPLIANCE_CASE_COMMENT
CREATE TABLE COMPLIANCE_CASE_COMMENT (
    comment_id INT AUTO_INCREMENT PRIMARY KEY,
    case_id INT NOT NULL,
    user_id INT,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ccc_case FOREIGN KEY (case_id) REFERENCES COMPLIANCE_CASE(case_id) ON DELETE CASCADE,
    CONSTRAINT fk_ccc_user FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE SET NULL
);

-- 17. COMPLIANCE_CASE_ATTACHMENT
CREATE TABLE COMPLIANCE_CASE_ATTACHMENT (
    attachment_id INT AUTO_INCREMENT PRIMARY KEY,
    case_id INT NOT NULL,
    uploaded_by INT,
    s3_url TEXT NOT NULL,
    file_name VARCHAR(255),
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_cca_case FOREIGN KEY (case_id) REFERENCES COMPLIANCE_CASE(case_id) ON DELETE CASCADE,
    CONSTRAINT fk_cca_user FOREIGN KEY (uploaded_by) REFERENCES Users(user_id) ON DELETE SET NULL
);

-- 18. COMPLIANCE_EVALUATION_TRACE
CREATE TABLE COMPLIANCE_EVALUATION_TRACE (
    evaluation_id INT AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    report_id INT NULL,
    uploaded_documents JSON,
    ocr_status VARCHAR(50),
    canonical_fields JSON,
    matched_regulations INT DEFAULT 0,
    matched_regulation_versions INT DEFAULT 0,
    matched_sections INT DEFAULT 0,
    matched_clauses INT DEFAULT 0,
    matched_requirements INT DEFAULT 0,
    matched_rules INT DEFAULT 0,
    executed_rules INT DEFAULT 0,
    passed_rules INT DEFAULT 0,
    failed_rules INT DEFAULT 0,
    skipped_rules INT DEFAULT 0,
    final_compliance_score DECIMAL(5,2),
    final_status VARCHAR(50),
    pipeline_results JSON,
    error_reason TEXT NULL,
    
    -- Execution timestamps
    start_time TIMESTAMP NULL,
    ocr_end_time TIMESTAMP NULL,
    parser_end_time TIMESTAMP NULL,
    mapping_end_time TIMESTAMP NULL,
    reg_matching_end_time TIMESTAMP NULL,
    rule_eval_end_time TIMESTAMP NULL,
    case_creation_end_time TIMESTAMP NULL,
    end_time TIMESTAMP NULL,
    
    CONSTRAINT fk_cet_prod FOREIGN KEY (product_id) REFERENCES Product(product_id) ON DELETE CASCADE,
    CONSTRAINT fk_cet_report FOREIGN KEY (report_id) REFERENCES Compliance_Report(report_id) ON DELETE SET NULL
);

-- 19. RULE_EXECUTION_LOG
CREATE TABLE RULE_EXECUTION_LOG (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    evaluation_id INT NOT NULL,
    rule_id INT NOT NULL,
    regulation_id INT NULL,
    version_id INT NULL,
    section_id INT NULL,
    clause_id INT NULL,
    requirement_id INT NULL,
    rule_name VARCHAR(255),
    expected_value TEXT,
    actual_value TEXT,
    operator VARCHAR(50),
    status ENUM('PASS', 'FAIL', 'SKIPPED') NOT NULL,
    reason TEXT,
    evidence_used JSON,
    confidence DECIMAL(5,2),
    score_contribution DECIMAL(5,2),
    execution_time_ms INT,
    skip_reason VARCHAR(100),
    CONSTRAINT fk_rel_eval FOREIGN KEY (evaluation_id) REFERENCES COMPLIANCE_EVALUATION_TRACE(evaluation_id) ON DELETE CASCADE,
    CONSTRAINT fk_rel_rule FOREIGN KEY (rule_id) REFERENCES RKMS_Rule(rule_id) ON DELETE CASCADE
);

-- 20. OCR_EVALUATION_TRACE
CREATE TABLE OCR_EVALUATION_TRACE (
    ocr_trace_id INT AUTO_INCREMENT PRIMARY KEY,
    document_id INT NOT NULL,
    raw_ocr_json JSON,
    detected_key VARCHAR(255),
    matched_alias VARCHAR(255),
    canonical_field VARCHAR(255),
    confidence DECIMAL(5,2),
    status ENUM('ACCEPTED', 'REJECTED', 'IGNORED') DEFAULT 'IGNORED',
    reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_oet_doc FOREIGN KEY (document_id) REFERENCES Document(document_id) ON DELETE CASCADE
);

-- 21. REGULATION_MATCHING_TRACE
CREATE TABLE REGULATION_MATCHING_TRACE (
    match_id INT AUTO_INCREMENT PRIMARY KEY,
    evaluation_id INT NOT NULL,
    domain_id INT,
    region_id INT,
    authorities_found INT DEFAULT 0,
    regulations_found INT DEFAULT 0,
    versions_found INT DEFAULT 0,
    sections_found INT DEFAULT 0,
    clauses_found INT DEFAULT 0,
    requirements_found INT DEFAULT 0,
    rules_found INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_rmt_eval FOREIGN KEY (evaluation_id) REFERENCES COMPLIANCE_EVALUATION_TRACE(evaluation_id) ON DELETE CASCADE
);

-- 22. RKMS_TEST_CASE
CREATE TABLE RKMS_TEST_CASE (
    test_id INT AUTO_INCREMENT PRIMARY KEY,
    test_name VARCHAR(255) NOT NULL,
    domain_id INT NOT NULL,
    region_id INT NOT NULL,
    expected_result ENUM('PASS', 'FAIL', 'PARTIAL') NOT NULL,
    
    -- Ground truth references
    ref_regulation_id INT,
    ref_version_id INT,
    ref_section_id INT,
    ref_clause_id INT,
    ref_req_id INT,
    ref_rule_id INT,
    ref_evidence_type_id INT,
    
    expected_canonical_fields JSON,
    expected_violations JSON,
    expected_compliance_score DECIMAL(5,2),
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tc_domain FOREIGN KEY (domain_id) REFERENCES RKMS_Domain(domain_id) ON DELETE CASCADE,
    CONSTRAINT fk_tc_region FOREIGN KEY (region_id) REFERENCES Region(region_id) ON DELETE CASCADE
);

-- 23. RKMS_REFERENCE_DATASET
CREATE TABLE RKMS_REFERENCE_DATASET (
    dataset_id INT AUTO_INCREMENT PRIMARY KEY,
    document_name VARCHAR(255) NOT NULL,
    domain_id INT NOT NULL,
    region_id INT NOT NULL,
    expected_fields JSON,
    expected_rules JSON,
    expected_score DECIMAL(5,2),
    expected_status ENUM('COMPLIANT', 'NON_COMPLIANT', 'PARTIALLY_COMPLIANT') NOT NULL,
    reference_document_path TEXT,
    last_verified TIMESTAMP NULL,
    verified_by VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_rd_domain FOREIGN KEY (domain_id) REFERENCES RKMS_Domain(domain_id) ON DELETE CASCADE,
    CONSTRAINT fk_rd_region FOREIGN KEY (region_id) REFERENCES Region(region_id) ON DELETE CASCADE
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

-- ==========================================
-- PERFORMANCE INDICES
-- ==========================================
CREATE INDEX idx_cr_product_time ON Compliance_Report (product_id, timestamp);
CREATE INDEX idx_cet_product_time ON COMPLIANCE_EVALUATION_TRACE (product_id, start_time);
CREATE INDEX idx_sale_date ON Sale (sale_date);
CREATE INDEX idx_sp_sale_id ON Sale_Product (sale_id);
CREATE INDEX idx_sp_product_id ON Sale_Product (product_id);
