-- ============================================================
-- ComplyAI Demo Seed Data
-- Updated for Dynamic Category/Region Logic
-- ============================================================

USE complyai_db;

-- Clear existing data
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE Analysis_History;
TRUNCATE TABLE Violation;
TRUNCATE TABLE Compliance_Report;
TRUNCATE TABLE Document;
TRUNCATE TABLE RKMS_Rule_Evidence;
TRUNCATE TABLE RKMS_Rule;
TRUNCATE TABLE RKMS_Requirement;
TRUNCATE TABLE RKMS_Clause;
TRUNCATE TABLE RKMS_Section;
TRUNCATE TABLE RKMS_Regulation_Version;
TRUNCATE TABLE RKMS_Regulation;
TRUNCATE TABLE Canonical_Field_Mapping;
TRUNCATE TABLE Regulation_Draft;
TRUNCATE TABLE RKMS_Domain;
TRUNCATE TABLE Sale_Product;
TRUNCATE TABLE Sale;
TRUNCATE TABLE Product;
TRUNCATE TABLE General_User;
TRUNCATE TABLE Administrator;
TRUNCATE TABLE Users;
TRUNCATE TABLE Region;
SET FOREIGN_KEY_CHECKS = 1;

-- ========== 1. REGIONS ==========
INSERT INTO Region (region_id, region_name) VALUES
(1, 'India'),
(2, 'USA'),
(3, 'Europe');

-- ========== 2. USERS ==========
INSERT INTO Users (user_id, username, email, password_hash, role) VALUES
(1, 'admin_super', 'admin@complyai.com', 'hashed_pw_admin1', 'Admin'),
(2, 'vendor_tech', 'tech@globaltrade.com', 'hashed_pw_user1', 'User'),
(3, 'vendor_health', 'medical@careplus.com', 'hashed_pw_user2', 'User'),
(4, 'vendor_food', 'ops@freshfoods.in', 'hashed_pw_user3', 'User');

INSERT INTO Administrator (admin_id, department) VALUES
(1, 'Global Compliance Oversight');

INSERT INTO General_User (general_user_id, company_name) VALUES
(2, 'Global Trade Inc.'),
(3, 'CarePlus Solutions'),
(4, 'Fresh Foods India');

-- ========== 3. RKMS DOMAINS & REGULATIONS ==========
INSERT INTO RKMS_Domain (domain_id, name) VALUES
(1, 'Healthcare'),
(2, 'Food'),
(3, 'Fintech'),
(4, 'SaaS');

INSERT INTO RKMS_Regulation (regulation_id, name, authority, domain_id, region_id) VALUES
(1, 'CDSCO', 'Central Drugs Standard Control Organisation', 1, 1),
(2, 'FSSAI', 'Food Safety and Standards Authority of India', 2, 1),
(3, 'RBI Guidelines', 'Reserve Bank of India', 3, 1),
(4, 'GDPR', 'Information Commissioner', 4, 3);

INSERT INTO RKMS_Regulation_Version (version_id, regulation_id, version_string, publication_date, effective_date, status) VALUES
(1, 1, '2020', '2020-01-01', '2020-01-01', 'ACTIVE'),
(2, 2, '2019', '2019-01-01', '2019-01-01', 'ACTIVE'),
(3, 3, '2021', '2021-01-01', '2021-01-01', 'ACTIVE'),
(4, 4, '2018', '2018-05-25', '2018-05-25', 'ACTIVE');

INSERT INTO RKMS_Section (section_id, version_id, section_number, title, raw_text) VALUES
(1, 1, 'Sec 21', 'Manufacturing License', 'Every manufacturer must have a valid manufacturing license.'),
(2, 1, 'Sec 24', 'Drug Classification', 'The classification of the drug must be clearly stated.'),
(3, 2, 'Sec 31', 'FSSAI Certificate', 'Food businesses must carry an active FSSAI certificate.'),
(4, 3, 'Sec 5', 'Security Audit', 'CERT-In security audit is mandatory.'),
(5, 4, 'Art 13', 'Privacy Policy', 'Data controllers must provide a privacy policy.');

INSERT INTO RKMS_Clause (clause_id, section_id, clause_number, raw_text) VALUES
(1, 1, '21.1', 'Upload valid CDSCO Manufacturing License.'),
(2, 2, '24.1', 'Provide the specific drug classification type.'),
(3, 3, '31.1', 'Upload active FSSAI License/Certificate and enter the 14-digit FSSAI license number.'),
(4, 4, '5.1', 'Upload latest CERT-In empaneled security audit.'),
(5, 5, '13.1', 'Upload comprehensive Privacy Policy.');

INSERT INTO RKMS_Requirement (req_id, clause_id, description) VALUES
(1, 1, 'Manufacturing License is required.'),
(2, 2, 'Drug Type is required.'),
(3, 3, 'FSSAI Certificate is required.'),
(4, 3, 'FSSAI License Field must be valid.'),
(5, 4, 'Security Audit is required.'),
(6, 5, 'Privacy Policy is required.');

INSERT INTO RKMS_Rule (rule_id, req_id, rule_name, description, expected_field, validation_type, expected_value, severity, weight, recommendation) VALUES
(1, 1, 'Missing Manufacturing License', 'Must have a license document', 'has_manufacturing_license', 'EXISTS', 'true', 'CRITICAL', 30, 'Upload valid CDSCO Manufacturing License.'),
(2, 2, 'Drug Type not specified', 'Drug type must be present', 'drugType', 'EXISTS', 'true', 'HIGH', 15, 'Provide the specific drug classification type.'),
(3, 3, 'Missing FSSAI Certificate', 'Must have FSSAI doc', 'has_fssai_certificate', 'EXISTS', 'true', 'CRITICAL', 35, 'Upload active FSSAI License/Certificate.'),
(4, 4, 'FSSAI License Field', '14 digit number', 'fssaiLicenseNumber', 'REGEX', '^[0-9]{14}$', 'HIGH', 15, 'Enter the 14-digit FSSAI license number.'),
(5, 5, 'Missing Security Audit', 'Must have audit doc', 'has_security_audit', 'EXISTS', 'true', 'CRITICAL', 30, 'Upload latest CERT-In empaneled security audit.'),
(6, 6, 'Privacy Policy Missing', 'Must have privacy policy', 'has_privacy_policy', 'EXISTS', 'true', 'CRITICAL', 40, 'Upload comprehensive Privacy Policy.');

INSERT INTO RKMS_Rule_Evidence (evidence_id, rule_id, document_type_needed) VALUES
(1, 1, 'Manufacturing License'),
(2, 3, 'FSSAI Certificate'),
(3, 5, 'Security Audit'),
(4, 6, 'Privacy Policy');

INSERT INTO Canonical_Field_Mapping (mapping_id, raw_textract_key, canonical_field, domain_id) VALUES
(1, 'extractedLicenseNumber', 'manufacturing_license_number', 1),
(2, 'extractedFssaiNumber', 'fssaiLicenseNumber', 2);

-- ========== 4. PRODUCTS ==========
-- 1. COMPLIANT (SaaS, India)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(1, 'HireSense AI', 'AI recruitment', 'SaaS', 299.00, 1, '2026-03-01 10:00:00', '{"collectsPersonalData": true}');

-- 2. NON_COMPLIANT (Food, USA)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(2, 'Quick Brew', 'Coffee', 'Food', 12.50, 2, '2026-03-02 11:00:00', '{"fdaRegistration": false}');

-- 3. PENDING (Hardware, Europe)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(3, 'Smart Widget', 'IoT Device', 'Hardware', 45.00, 3, '2026-03-05 09:30:00', '{}');

-- 4. COMPLIANT (Healthcare, USA)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(4, 'CareMonitor', 'Remote patient', 'Healthcare', 89.00, 2, '2026-03-08 14:00:00', '{}');

-- 5. NON_COMPLIANT (Fintech, India)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(5, 'SwiftPay', 'Payment gateway', 'Fintech', 150.00, 1, '2026-03-10 15:20:00', '{}');

-- 6. COMPLIANT (Food, Europe)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(6, 'EuroSnack', 'Chips', 'Food', 3.50, 3, '2026-03-12 16:45:00', '{}');

-- 7. NON_COMPLIANT (SaaS, Europe)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(7, 'AutoLawyer AI', 'Legal AI', 'SaaS', 49.99, 3, '2026-03-15 10:15:00', '{}');

-- 8. COMPLIANT (Fintech, USA)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(8, 'SecureTrade', 'Stock broker', 'Fintech', 20.00, 2, '2026-03-18 11:10:00', '{}');

-- 9. NON_COMPLIANT (SaaS, USA)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(9, 'CloudSync', 'Storage', 'SaaS', 9.99, 2, '2026-03-20 12:30:00', '{}');

-- 10. NON_COMPLIANT (Healthcare, India)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(10, 'HealthBot', 'Diagnosis app', 'Healthcare', 15.00, 1, '2026-03-22 09:00:00', '{"drugType": ""}');

-- 11. COMPLIANT (Food, India)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(11, 'SpiceMix', 'Spices', 'Food', 5.00, 1, '2026-03-25 08:45:00', '{"fssaiLicenseNumber": "12345678901234"}');

-- 12. PENDING (Toys, USA)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(12, 'HoverBall', 'Toy', 'Toys', 25.00, 2, '2026-03-28 14:20:00', '{}');

-- 13. COMPLIANT (Healthcare, Europe)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(13, 'MediScan', 'MRI software', 'Healthcare', 5000.00, 3, '2026-04-01 10:05:00', '{}');

-- 14. NON_COMPLIANT (Food, Europe)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(14, 'PartyDrink', 'Alcohol mix', 'Food', 18.00, 3, '2026-04-05 16:30:00', '{}');

-- 15. COMPLIANT (Fintech, Europe)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(15, 'EuroPay', 'Digital wallet', 'Fintech', 0.00, 3, '2026-04-08 11:55:00', '{}');

-- 16. NON_COMPLIANT (SaaS, India)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(16, 'DataMine', 'Analytics', 'SaaS', 199.00, 1, '2026-04-12 13:40:00', '{}');

-- 17. COMPLIANT (Healthcare, India)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(17, 'CureAll', 'Medicine', 'Healthcare', 12.00, 1, '2026-04-15 09:15:00', '{"drugType": "Prescription"}');

-- 18. COMPLIANT (Food, USA)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(18, 'BurgerPack', 'Frozen food', 'Food', 8.50, 2, '2026-04-18 10:25:00', '{}');

-- ========== 5. COMPLIANCE REPORTS & VIOLATIONS ==========
INSERT INTO Compliance_Report (report_id, product_id, score, status) VALUES
(1, 1, 100, 'COMPLIANT'),
(2, 2, 0, 'NON_COMPLIANT'),
(3, 10, 50, 'NON_COMPLIANT'),
(4, 11, 100, 'COMPLIANT'),
(5, 17, 100, 'COMPLIANT');

INSERT INTO Violation (violation_id, report_id, rule_id, reason, missing_evidence) VALUES
(1, 3, 1, 'Missing Manufacturing License', 'Manufacturing License not uploaded'),
(2, 3, 2, 'Drug Type not specified', 'Missing field: drugType');

INSERT INTO Document (document_id, product_id, document_type, original_filename, status, parsed_json) VALUES
(1, 11, 'FSSAI Certificate', 'fssai_cert.pdf', 'VALIDATED', '{"extractedFssaiNumber": "12345678901234", "status": "ACTIVE"}'),
(2, 17, 'Manufacturing License', 'license.pdf', 'VALIDATED', '{"extractedLicenseNumber": "ABC1234", "status": "VALID"}');




-- ========== 6. SALES AND SALE_PRODUCTS ==========
INSERT INTO Sale (sale_id, user_id, total_amount, sale_date, region_id) VALUES
(1, 4, 897.00, '2026-04-05 02:37:30', 1),
(2, 3, 62.50, '2026-03-24 11:50:56', 2),
(3, 3, 29.97, '2026-04-01 16:55:27', 2),
(4, 2, 225.00, '2026-03-14 23:34:29', 3),
(5, 2, 54.00, '2026-03-22 09:31:40', 3),
(6, 3, 49.99, '2026-03-19 23:46:36', 3),
(7, 2, 45.00, '2026-03-27 00:12:09', 3),
(8, 4, 19.98, '2026-04-08 06:15:03', 2),
(9, 2, 50.00, '2026-03-19 20:33:51', 3),
(10, 2, 40.00, '2026-03-15 07:27:54', 2),
(11, 4, 30.00, '2026-03-27 22:51:35', 1),
(12, 4, 10.50, '2026-03-13 19:26:46', 3),
(13, 2, 100.00, '2026-04-14 21:29:08', 2),
(14, 4, 48.00, '2026-04-07 20:18:11', 1),
(15, 2, 10.00, '2026-04-10 10:11:53', 3),
(16, 3, 17.50, '2026-03-20 15:37:07', 3),
(17, 3, 54.00, '2026-04-14 04:49:47', 3),
(18, 4, 90.00, '2026-03-20 23:02:57', 3),
(19, 4, 60.00, '2026-03-25 22:26:29', 1),
(20, 2, 398.00, '2026-04-07 19:58:51', 1),
(21, 2, 445.00, '2026-04-11 08:41:31', 2),
(22, 2, 12.50, '2026-04-10 02:04:10', 2),
(23, 2, 49.95, '2026-03-26 15:19:01', 2),
(24, 4, 10.00, '2026-03-29 02:28:44', 1),
(25, 2, 796.00, '2026-03-21 10:14:21', 1);

INSERT INTO Sale_Product (sale_id, product_id, quantity, unit_price) VALUES
(1, 1, 3, 299.00),
(2, 2, 5, 12.50),
(3, 9, 3, 9.99),
(4, 3, 5, 45.00),
(5, 14, 3, 18.00),
(6, 7, 1, 49.99),
(7, 3, 1, 45.00),
(8, 9, 2, 9.99),
(9, 15, 5, 10.00),
(10, 8, 2, 20.00),
(11, 10, 2, 15.00),
(12, 6, 3, 3.50),
(13, 8, 5, 20.00),
(14, 17, 4, 12.00),
(15, 15, 1, 10.00),
(16, 6, 5, 3.50),
(17, 14, 3, 18.00),
(18, 3, 2, 45.00),
(19, 10, 4, 15.00),
(20, 16, 2, 199.00),
(21, 4, 5, 89.00),
(22, 2, 1, 12.50),
(23, 9, 5, 9.99),
(24, 11, 2, 5.00),
(25, 16, 4, 199.00);
