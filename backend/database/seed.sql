-- 1. Reset Data
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE RKMS_Rule_Evidence;
TRUNCATE TABLE RKMS_Rule;
TRUNCATE TABLE RKMS_Requirement;
TRUNCATE TABLE RKMS_Clause;
TRUNCATE TABLE RKMS_Section;
TRUNCATE TABLE RKMS_Regulation_Version;
TRUNCATE TABLE RKMS_Regulation;
TRUNCATE TABLE RKMS_Authority;
TRUNCATE TABLE RKMS_Domain;
TRUNCATE TABLE DOCUMENT_TYPE;
TRUNCATE TABLE RKMS_Domain_Document_Type;
TRUNCATE TABLE RKMS_Canonical_Alias;
SET FOREIGN_KEY_CHECKS = 1;

-- 1b. Regions
INSERT INTO Region (region_id, region_name) VALUES 
(1, 'Global'),
(2, 'India'),
(3, 'USA'),
(4, 'Europe')
ON DUPLICATE KEY UPDATE region_name=VALUES(region_name);

-- 2. Domains
INSERT INTO RKMS_Domain (domain_id, name) VALUES 
(1, 'Healthcare'),
(2, 'Food'),
(3, 'FinTech'),
(4, 'Software');

-- 3. Document Types
INSERT INTO DOCUMENT_TYPE (type_id, name, description) VALUES 
(1, 'Medical Device License', 'Official license to sell medical devices'),
(2, 'FSSAI License', 'Food safety license'),
(3, 'Privacy Policy', 'Data privacy terms'),
(4, 'Manufacturing License', 'License to manufacture goods'),
(5, 'ISO 27001 Certificate', 'Information security certificate');

-- 3a. Domain Document Types Mapping
INSERT INTO RKMS_Domain_Document_Type (domain_id, type_id, is_mandatory) VALUES 
(1, 1, TRUE),  -- Healthcare -> Medical Device License (Mandatory)
(1, 4, TRUE),  -- Healthcare -> Manufacturing License (Mandatory)
(2, 2, TRUE),  -- Food -> FSSAI License (Mandatory)
(3, 3, TRUE),  -- FinTech -> Privacy Policy (Mandatory)
(3, 5, FALSE), -- FinTech -> ISO 27001 (Optional)
(4, 3, TRUE),  -- Software -> Privacy Policy (Mandatory)
(4, 5, FALSE); -- Software -> ISO 27001 (Optional)

-- 4. Canonical Aliases
INSERT INTO RKMS_Canonical_Alias (alias_name, canonical_field, domain_id) VALUES 
('licence no', 'license_number', 1),
('license no', 'license_number', 1),
('license #', 'license_number', 1),
('fssai', 'fssaiLicenseNumber', 2),
('batch no', 'batch_number', 1),
('lot no', 'batch_number', 1),
('expiry date', 'expiry_date', 1),
('exp date', 'expiry_date', 1);

-- 5. Authorities
-- (India = Region 2, USA = Region 3, Europe = Region 4)
INSERT INTO RKMS_Authority (authority_id, name, country, region_id, domain_id) VALUES 
(1, 'CDSCO', 'India', 2, 1),
(2, 'FDA', 'USA', 3, 1),
(3, 'European Commission', 'Europe', 4, 1),
(4, 'FSSAI', 'India', 2, 2),
(5, 'RBI', 'India', 2, 3),
(6, 'EDPB', 'Europe', 4, 4);

-- 6. Regulations
INSERT INTO RKMS_Regulation (regulation_id, name, regulation_code, official_source_url, authority_id, domain_id, region_id) VALUES 
(1, 'Medical Device Rules 2017', 'MDR2017', 'https://cdsco.gov.in', 1, 1, 2),
(2, 'FSSAI Licensing and Registration of Food Businesses', 'FSSAI-L', 'https://fssai.gov.in', 4, 2, 2),
(3, 'General Data Protection Regulation', 'GDPR', 'https://gdpr-info.eu', 6, 4, 4),
(4, 'RBI KYC Master Direction', 'RBI-KYC', 'https://rbi.org.in', 5, 3, 2);

-- 7. Regulation Versions
INSERT INTO RKMS_Regulation_Version (version_id, regulation_id, version_string, publication_date, effective_date, status) VALUES 
(1, 1, '2017.1', '2017-01-01', '2017-01-01', 'ACTIVE'),
(2, 2, '2011.1', '2011-08-01', '2011-08-01', 'ACTIVE'),
(3, 3, '2018.1', '2016-04-27', '2018-05-25', 'ACTIVE'),
(4, 4, '2016.1', '2016-02-25', '2016-02-25', 'ACTIVE');

-- 8. Sections
INSERT INTO RKMS_Section (section_id, version_id, section_number, title) VALUES 
(1, 1, 'Chapter 4', 'Manufacture for Sale or for Distribution'),
(2, 2, 'Part II', 'General Requirements on Hygienic and Sanitary Practices'),
(3, 3, 'Chapter 2', 'Principles'),
(4, 4, 'Chapter III', 'Customer Acceptance Policy');

-- 9. Clauses
INSERT INTO RKMS_Clause (clause_id, section_id, clause_number, raw_text) VALUES 
(1, 1, 'Rule 20', 'Application for grant of licence or loan licence to manufacture for sale or for distribution.'),
(2, 2, '2.1.1', 'Food Business Operator must possess a valid FSSAI license.'),
(3, 3, 'Article 5', 'Personal data shall be processed lawfully, fairly and in a transparent manner.'),
(4, 4, 'Section 16', 'REs shall establish a policy for customer acceptance, ensuring KYC documents are collected.');

-- 10. Requirements
INSERT INTO RKMS_Requirement (req_id, clause_id, description) VALUES 
(1, 1, 'Manufacturer must have a valid Medical Device Manufacturing License.'),
(2, 2, 'The product must be associated with a valid 14-digit FSSAI license number.'),
(3, 3, 'The application must collect explicit user consent and have a privacy policy.'),
(4, 4, 'Financial product must have a valid KYC Policy document.');

-- 11. Rules (Using the new operators)
INSERT INTO RKMS_Rule (rule_id, req_id, rule_name, description, expected_field, validation_type, expected_value, severity, weight, recommendation) VALUES 
(1, 1, 'Valid Medical Device License', 'Checks if a valid license exists.', 'license_number', 'EXISTS', 'true', 'CRITICAL', 30, 'Upload a valid Medical Device Manufacturing License.'),
(2, 2, 'FSSAI License 14 Digits', 'Checks if the FSSAI license is exactly 14 digits.', 'fssaiLicenseNumber', 'REGEX', '^[0-9]{14}$', 'CRITICAL', 50, 'Ensure the FSSAI license is 14 digits.'),
(3, 3, 'Has Privacy Policy', 'Checks if the product has a privacy policy.', 'has_privacy_policy', 'EQUALS', '1', 'HIGH', 20, 'Enable the Privacy Policy requirement in product settings.'),
(4, 4, 'KYC Policy Present', 'Checks if a KYC policy document has been uploaded and detected.', 'has_kyc_policy', 'EXISTS', 'true', 'CRITICAL', 40, 'Upload a valid KYC policy document.');

-- 12. Rule Evidence
INSERT INTO RKMS_Rule_Evidence (evidence_id, rule_id, type_id) VALUES 
(1, 1, 1),
(2, 1, 4),
(3, 2, 2);

-- 13. Users
INSERT INTO Users (user_id, username, email, password_hash, role) VALUES 
(1, 'admin', 'admin@aegiscompliance.com', 'hash', 'Admin'),
(2, 'johndoe', 'john@example.com', 'hash', 'User'),
(3, 'janedoe', 'jane@example.com', 'hash', 'User'),
(4, 'bobsmith', 'bob@example.com', 'hash', 'User');

-- 14. Products
INSERT INTO Product (product_id, product_name, description, category, price, region_id) VALUES 
(1, 'Surgical Mask 100pk', 'High quality masks', 'Healthcare', 299, 1),
(2, 'Organic Apples', 'Fresh fruits', 'Food', 12.5, 2),
(3, 'Finance App Premium', 'FinTech software', 'FinTech', 45, 3),
(4, 'Stethoscope', 'Medical device', 'Healthcare', 89, 2),
(5, 'ERP System', 'Software', 'Software', 150, 1),
(6, 'Vitamin C', 'Supplements', 'Healthcare', 3.5, 3),
(7, 'Stock API', 'FinTech API', 'FinTech', 49.99, 3),
(8, 'Pasta', 'Italian pasta', 'Food', 20, 2),
(9, 'Honey', 'Raw honey', 'Food', 9.99, 2),
(10, 'CRM Software', 'B2B Software', 'Software', 15, 1),
(11, 'Bandages', 'First aid', 'Healthcare', 5, 1),
(12, 'Olive Oil', 'Extra virgin', 'Food', 25, 2),
(13, 'Payment Gateway', 'FinTech', 'FinTech', 5000, 3),
(14, 'HR Software', 'Software', 'Software', 18, 3),
(15, 'Free Trial Software', 'Software', 'Software', 0, 3),
(16, 'Wheelchair', 'Medical', 'Healthcare', 199, 1),
(17, 'Gloves', 'Medical', 'Healthcare', 12, 1),
(18, 'Bread', 'Bakery', 'Food', 8.5, 2);

-- 15. Compliance Reports
INSERT INTO Compliance_Report (report_id, product_id, status, score) VALUES 
(1, 1, 'COMPLIANT', 95),
(2, 2, 'NON_COMPLIANT', 45),
(3, 3, 'COMPLIANT', 100),
(4, 4, 'NON_COMPLIANT', 25),
(5, 5, 'NON_COMPLIANT', 30);

-- 16. Violations
INSERT INTO Violation (violation_id, report_id, rule_id, reason, missing_evidence) VALUES 
(1, 2, 2, 'FSSAI License number is missing or invalid.', 'FSSAI Certificate'),
(2, 4, 1, 'Medical Device Manufacturing License not provided.', 'Medical Device License'),
(3, 5, 3, 'Privacy Policy is completely missing from product terms.', 'Privacy Policy PDF');

-- ========== 6. SALES AND SALE_PRODUCTS ==========
INSERT INTO Sale (sale_id, user_id, total_amount, sale_date, region_id) VALUES
(1, 2, 299.00, '2026-03-05 10:00:00', 1),
(2, 3, 25.00, '2026-03-10 12:30:00', 2),
(3, 4, 150.00, '2026-03-15 09:15:00', 1),
(4, 2, 45.00, '2026-03-20 14:45:00', 3),
(5, 3, 20.00, '2026-03-25 11:20:00', 2),
(6, 4, 3.50, '2026-04-02 08:10:00', 3),
(7, 2, 49.99, '2026-04-05 16:05:00', 3),
(8, 3, 25.00, '2026-04-10 13:50:00', 2),
(9, 4, 18.00, '2026-04-15 10:30:00', 3),
(10, 2, 5000.00, '2026-04-20 09:00:00', 3);

INSERT INTO Sale_Product (sale_id, product_id, quantity, unit_price) VALUES
(1, 1, 1, 299.00),
(2, 2, 2, 12.50),
(3, 5, 1, 150.00),
(4, 3, 1, 45.00),
(5, 8, 1, 20.00),
(6, 6, 1, 3.50),
(7, 7, 1, 49.99),
(8, 12, 1, 25.00),
(9, 14, 1, 18.00),
(10, 13, 1, 5000.00);

-- 17. RKMS Reference Dataset (E2E Integration Test Gold Standards)
INSERT INTO RKMS_REFERENCE_DATASET (dataset_id, document_name, domain_id, region_id, expected_fields, expected_rules, expected_score, expected_status, reference_document_path, last_verified, verified_by) VALUES
(1, 'E2E_Healthcare_Doc', 1, 2, '{"license_number": "MDL-9999"}', '[{"rule_id": 1, "expected_status": "PASS"}]', 100.00, 'COMPLIANT', '/mock/s3/healthcare_doc.pdf', CURRENT_TIMESTAMP, 'System'),
(2, 'E2E_Food_Doc', 2, 2, '{"fssaiLicenseNumber": "10012011009999"}', '[{"rule_id": 2, "expected_status": "PASS"}]', 100.00, 'COMPLIANT', '/mock/s3/food_doc.pdf', CURRENT_TIMESTAMP, 'System'),
(3, 'E2E_Software_Doc', 4, 4, '{"has_privacy_policy": "1"}', '[{"rule_id": 3, "expected_status": "PASS"}]', 100.00, 'COMPLIANT', '/mock/s3/software_doc.pdf', CURRENT_TIMESTAMP, 'System'),
(4, 'E2E_FinTech_Doc', 3, 2, '{"has_kyc_policy": "true"}', '[{"rule_id": 4, "expected_status": "PASS"}]', 100.00, 'COMPLIANT', '/mock/s3/fintech_doc.pdf', CURRENT_TIMESTAMP, 'System');

-- 18. RKMS Test Cases (Golden Dataset)
INSERT INTO RKMS_TEST_CASE (test_id, test_name, domain_id, region_id, expected_result, ref_regulation_id, ref_version_id, ref_section_id, ref_clause_id, ref_req_id, ref_rule_id, ref_evidence_type_id, expected_canonical_fields, expected_violations, expected_compliance_score) VALUES
(1, 'Healthcare_PASS_0', 1, 2, 'PASS', 1, 1, 1, 1, 1, 1, 1, '{"license_number": "MDL-1000"}', '[]', 100.0),
(2, 'Healthcare_PASS_1', 1, 2, 'PASS', 1, 1, 1, 1, 1, 1, 1, '{"license_number": "MDL-1001"}', '[]', 100.0),
(3, 'Healthcare_PASS_2', 1, 2, 'PASS', 1, 1, 1, 1, 1, 1, 1, '{"license_number": "MDL-1002"}', '[]', 100.0),
(4, 'Healthcare_FAIL_Missing_3', 1, 2, 'FAIL', 1, 1, 1, 1, 1, 1, 1, '{}', '[{"rule_id": 1, "reason": "Check failed"}]', 0.0),
(5, 'Healthcare_FAIL_InvalidFormat_4', 1, 2, 'FAIL', 1, 1, 1, 1, 1, 1, 1, '{"license_number": null}', '[{"rule_id": 1, "reason": "Check failed"}]', 0.0),
(6, 'Healthcare_FAIL_WrongRegion_5', 1, 3, 'PASS', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '{}', '[]', 100.0),
(7, 'Healthcare_FAIL_Missing_6', 1, 2, 'FAIL', 1, 1, 1, 1, 1, 1, 1, '{}', '[{"rule_id": 1, "reason": "Check failed"}]', 0.0),
(8, 'Healthcare_PASS_7', 1, 2, 'PASS', 1, 1, 1, 1, 1, 1, 1, '{"license_number": "MDL-1003"}', '[]', 100.0),
(9, 'Healthcare_PASS_8', 1, 2, 'PASS', 1, 1, 1, 1, 1, 1, 1, '{"license_number": "MDL-1004"}', '[]', 100.0),
(10, 'Healthcare_FAIL_Missing_9', 1, 2, 'FAIL', 1, 1, 1, 1, 1, 1, 1, '{}', '[{"rule_id": 1, "reason": "Check failed"}]', 0.0),
(11, 'Food_PASS_0', 2, 2, 'PASS', 2, 2, 2, 2, 2, 2, 2, '{"fssaiLicenseNumber": "10012011001000"}', '[]', 100.0),
(12, 'Food_PASS_1', 2, 2, 'PASS', 2, 2, 2, 2, 2, 2, 2, '{"fssaiLicenseNumber": "10012011001001"}', '[]', 100.0),
(13, 'Food_PASS_2', 2, 2, 'PASS', 2, 2, 2, 2, 2, 2, 2, '{"fssaiLicenseNumber": "10012011001002"}', '[]', 100.0),
(14, 'Food_FAIL_InvalidLength_3', 2, 2, 'FAIL', 2, 2, 2, 2, 2, 2, 2, '{"fssaiLicenseNumber": "123"}', '[{"rule_id": 2, "reason": "Check failed"}]', 0.0),
(15, 'Food_FAIL_InvalidLength_4', 2, 2, 'FAIL', 2, 2, 2, 2, 2, 2, 2, '{"fssaiLicenseNumber": "12345"}', '[{"rule_id": 2, "reason": "Check failed"}]', 0.0),
(16, 'Food_FAIL_Missing_5', 2, 2, 'FAIL', 2, 2, 2, 2, 2, 2, 2, '{}', '[{"rule_id": 2, "reason": "Check failed"}]', 0.0),
(17, 'Food_PASS_6', 2, 2, 'PASS', 2, 2, 2, 2, 2, 2, 2, '{"fssaiLicenseNumber": "10012011001003"}', '[]', 100.0),
(18, 'Food_PASS_7', 2, 2, 'PASS', 2, 2, 2, 2, 2, 2, 2, '{"fssaiLicenseNumber": "10012011001004"}', '[]', 100.0),
(19, 'Food_FAIL_Missing_8', 2, 2, 'FAIL', 2, 2, 2, 2, 2, 2, 2, '{}', '[{"rule_id": 2, "reason": "Check failed"}]', 0.0),
(20, 'Food_FAIL_InvalidLength_9', 2, 2, 'FAIL', 2, 2, 2, 2, 2, 2, 2, '{"fssaiLicenseNumber": "AB12"}', '[{"rule_id": 2, "reason": "Check failed"}]', 0.0),
(21, 'Software_PASS_0', 4, 4, 'PASS', 3, 3, 3, 3, 3, 3, 3, '{"has_privacy_policy": "1"}', '[]', 100.0),
(22, 'Software_PASS_1', 4, 4, 'PASS', 3, 3, 3, 3, 3, 3, 3, '{"has_privacy_policy": "1"}', '[]', 100.0),
(23, 'Software_PASS_2', 4, 4, 'PASS', 3, 3, 3, 3, 3, 3, 3, '{"has_privacy_policy": "1"}', '[]', 100.0),
(24, 'Software_FAIL_Missing_3', 4, 4, 'FAIL', 3, 3, 3, 3, 3, 3, 3, '{"has_privacy_policy": "0"}', '[{"rule_id": 3, "reason": "Check failed"}]', 0.0),
(25, 'Software_FAIL_Null_4', 4, 4, 'FAIL', 3, 3, 3, 3, 3, 3, 3, '{}', '[{"rule_id": 3, "reason": "Check failed"}]', 0.0),
(26, 'Software_FAIL_Missing_5', 4, 4, 'FAIL', 3, 3, 3, 3, 3, 3, 3, '{"has_privacy_policy": "0"}', '[{"rule_id": 3, "reason": "Check failed"}]', 0.0),
(27, 'Software_PASS_6', 4, 4, 'PASS', 3, 3, 3, 3, 3, 3, 3, '{"has_privacy_policy": "1"}', '[]', 100.0),
(28, 'Software_PASS_7', 4, 4, 'PASS', 3, 3, 3, 3, 3, 3, 3, '{"has_privacy_policy": "1"}', '[]', 100.0),
(29, 'Software_FAIL_Null_8', 4, 4, 'FAIL', 3, 3, 3, 3, 3, 3, 3, '{}', '[{"rule_id": 3, "reason": "Check failed"}]', 0.0),
(30, 'Software_FAIL_Missing_9', 4, 4, 'FAIL', 3, 3, 3, 3, 3, 3, 3, '{"has_privacy_policy": "0"}', '[{"rule_id": 3, "reason": "Check failed"}]', 0.0),
(31, 'FinTech_PASS_0', 3, 2, 'PASS', 4, 4, 4, 4, 4, 4, NULL, '{"has_kyc_policy": "true"}', '[]', 100.0),
(32, 'FinTech_PASS_1', 3, 2, 'PASS', 4, 4, 4, 4, 4, 4, NULL, '{"has_kyc_policy": "true"}', '[]', 100.0),
(33, 'FinTech_PASS_2', 3, 2, 'PASS', 4, 4, 4, 4, 4, 4, NULL, '{"has_kyc_policy": "true"}', '[]', 100.0),
(34, 'FinTech_FAIL_3', 3, 2, 'FAIL', 4, 4, 4, 4, 4, 4, NULL, '{}', '[{"rule_id": 4, "reason": "Check failed"}]', 0.0),
(35, 'FinTech_FAIL_4', 3, 2, 'FAIL', 4, 4, 4, 4, 4, 4, NULL, '{}', '[{"rule_id": 4, "reason": "Check failed"}]', 0.0),
(36, 'FinTech_FAIL_5', 3, 2, 'FAIL', 4, 4, 4, 4, 4, 4, NULL, '{}', '[{"rule_id": 4, "reason": "Check failed"}]', 0.0),
(37, 'FinTech_PASS_6', 3, 2, 'PASS', 4, 4, 4, 4, 4, 4, NULL, '{"has_kyc_policy": "true"}', '[]', 100.0),
(38, 'FinTech_PASS_7', 3, 2, 'PASS', 4, 4, 4, 4, 4, 4, NULL, '{"has_kyc_policy": "true"}', '[]', 100.0),
(39, 'FinTech_FAIL_8', 3, 2, 'FAIL', 4, 4, 4, 4, 4, 4, NULL, '{}', '[{"rule_id": 4, "reason": "Check failed"}]', 0.0),
(40, 'FinTech_FAIL_9', 3, 2, 'FAIL', 4, 4, 4, 4, 4, 4, NULL, '{}', '[{"rule_id": 4, "reason": "Check failed"}]', 0.0);
