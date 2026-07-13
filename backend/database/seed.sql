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
(3, 'General Data Protection Regulation', 'GDPR', 'https://gdpr-info.eu', 6, 4, 4);

-- 7. Regulation Versions
INSERT INTO RKMS_Regulation_Version (version_id, regulation_id, version_string, publication_date, effective_date, status) VALUES 
(1, 1, '2017.1', '2017-01-01', '2017-01-01', 'ACTIVE'),
(2, 2, '2011.1', '2011-08-01', '2011-08-01', 'ACTIVE'),
(3, 3, '2018.1', '2016-04-27', '2018-05-25', 'ACTIVE');

-- 8. Sections
INSERT INTO RKMS_Section (section_id, version_id, section_number, title) VALUES 
(1, 1, 'Chapter 4', 'Manufacture for Sale or for Distribution'),
(2, 2, 'Part II', 'General Requirements on Hygienic and Sanitary Practices'),
(3, 3, 'Chapter 2', 'Principles');

-- 9. Clauses
INSERT INTO RKMS_Clause (clause_id, section_id, clause_number, raw_text) VALUES 
(1, 1, 'Rule 20', 'Application for grant of licence or loan licence to manufacture for sale or for distribution.'),
(2, 2, '2.1.1', 'Food Business Operator must possess a valid FSSAI license.'),
(3, 3, 'Article 5', 'Personal data shall be processed lawfully, fairly and in a transparent manner.');

-- 10. Requirements
INSERT INTO RKMS_Requirement (req_id, clause_id, description) VALUES 
(1, 1, 'Manufacturer must have a valid Medical Device Manufacturing License.'),
(2, 2, 'The product must be associated with a valid 14-digit FSSAI license number.'),
(3, 3, 'The application must collect explicit user consent and have a privacy policy.');

-- 11. Rules (Using the new operators)
INSERT INTO RKMS_Rule (rule_id, req_id, rule_name, description, expected_field, validation_type, expected_value, severity, weight, recommendation) VALUES 
(1, 1, 'Valid Medical Device License', 'Checks if a valid license exists.', 'license_number', 'EXISTS', 'true', 'CRITICAL', 30, 'Upload a valid Medical Device Manufacturing License.'),
(2, 2, 'FSSAI License 14 Digits', 'Checks if the FSSAI license is exactly 14 digits.', 'fssaiLicenseNumber', 'REGEX', '^[0-9]{14}$', 'CRITICAL', 50, 'Ensure the FSSAI license is 14 digits.'),
(3, 3, 'Has Privacy Policy', 'Checks if the product has a privacy policy.', 'has_privacy_policy', 'EQUALS', '1', 'HIGH', 20, 'Enable the Privacy Policy requirement in product settings.');

-- 12. Rule Evidence
INSERT INTO RKMS_Rule_Evidence (evidence_id, rule_id, type_id) VALUES 
(1, 1, 1),
(2, 1, 4),
(3, 2, 2);

-- 13. Users
INSERT INTO Users (user_id, username, email, password_hash, role) VALUES 
(1, 'admin', 'admin@complyai.com', 'hash', 'Admin'),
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
