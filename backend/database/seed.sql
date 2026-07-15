-- 1. Reset Data
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE RKMS_Rule_Evidence;
TRUNCATE TABLE RKMS_RULE_EXPECTATION;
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

-- 3. Document Types (Specific to Domain/Region)
INSERT INTO DOCUMENT_TYPE (type_id, name, description, region_id) VALUES 
(1, 'WHO Compliance Certificate', 'Global Healthcare', 1),
(2, 'Codex Food Safety Certificate', 'Global Food', 1),
(3, 'PCI DSS Compliance Report', 'Global FinTech', 1),
(4, 'ISO 27001 Certificate', 'Global Software', 1),

(5, 'FDA 510(k) Clearance', 'USA Healthcare Device', 3),
(6, 'HIPAA BAA', 'USA Healthcare Privacy', 3),
(7, 'FSMA Food Safety Plan', 'USA Food', 3),
(8, 'SOX Audit Report', 'USA FinTech', 3),
(9, 'CCPA Privacy Policy', 'USA Software', 3),

(10, 'EU CE Marking Certificate', 'Europe Healthcare', 4),
(11, 'EFSA Health Certificate', 'Europe Food', 4),
(12, 'PSD2 Authorization Certificate', 'Europe FinTech', 4),
(13, 'GDPR Data Processing Agreement', 'Europe Software', 4),

(14, 'CDSCO Manufacturing License', 'India Healthcare', 2),
(15, 'FSSAI License', 'India Food', 2),
(16, 'RBI KYC Audit Report', 'India FinTech', 2),
(17, 'DPDP Privacy Policy', 'India Software', 2);

-- 3a. Domain Document Types Mapping
INSERT INTO RKMS_Domain_Document_Type (domain_id, type_id, is_mandatory) VALUES 
(1, 1, TRUE), (2, 2, TRUE), (3, 3, TRUE), (4, 4, TRUE),
(1, 5, TRUE), (1, 6, TRUE), (2, 7, TRUE), (3, 8, TRUE), (4, 9, TRUE),
(1, 10, TRUE), (2, 11, TRUE), (3, 12, TRUE), (4, 13, TRUE),
(1, 14, TRUE), (2, 15, TRUE), (3, 16, TRUE), (4, 17, TRUE);

-- 4. Canonical Aliases (Generic)
INSERT INTO RKMS_Canonical_Alias (alias_name, canonical_field, domain_id) VALUES 
('licence no', 'license_number', 1),
('fssai', 'fssaiLicenseNumber', 2);

-- 5. Authorities
INSERT INTO RKMS_Authority (authority_id, name, country, region_id, domain_id) VALUES 
(1, 'WHO', 'Global', 1, 1),
(2, 'Codex Alimentarius', 'Global', 1, 2),
(3, 'PCI Council', 'Global', 1, 3),
(4, 'ISO', 'Global', 1, 4),
(5, 'FDA', 'USA', 3, 1),
(6, 'SEC', 'USA', 3, 3),
(7, 'California AG', 'USA', 3, 4),
(8, 'EMA', 'Europe', 4, 1),
(9, 'EFSA', 'Europe', 4, 2),
(10, 'EDPB', 'Europe', 4, 4),
(11, 'CDSCO', 'India', 2, 1),
(12, 'FSSAI', 'India', 2, 2),
(13, 'RBI', 'India', 2, 3),
(14, 'MeitY', 'India', 2, 4);

-- 6. Regulations
INSERT INTO RKMS_Regulation (regulation_id, name, regulation_code, official_source_url, authority_id, domain_id, region_id) VALUES 
(1, 'WHO Medical Device Guidelines', 'WHO-MD', 'https://who.int', 1, 1, 1),
(2, 'Codex Alimentarius', 'CODEX', 'https://fao.org', 2, 2, 1),
(3, 'PCI-DSS v4.0', 'PCI-DSS', 'https://pcisecuritystandards.org', 3, 3, 1),
(4, 'ISO 27001 Security Baseline', 'ISO27001', 'https://iso.org', 4, 4, 1),
(5, 'FDA Title 21 CFR', 'FDA-CFR', 'https://fda.gov', 5, 1, 3),
(6, 'HIPAA', 'HIPAA', 'https://hhs.gov', 5, 1, 3),
(7, 'FDA FSMA', 'FSMA', 'https://fda.gov', 5, 2, 3),
(8, 'SOX Act', 'SOX', 'https://sec.gov', 6, 3, 3),
(9, 'CCPA', 'CCPA', 'https://oag.ca.gov', 7, 4, 3),
(10, 'EU MDR', 'EU-MDR', 'https://ema.europa.eu', 8, 1, 4),
(11, 'EFSA General Food Law', 'EFSA-GFL', 'https://efsa.europa.eu', 9, 2, 4),
(12, 'PSD2', 'PSD2', 'https://eba.europa.eu', 10, 3, 4),
(13, 'GDPR', 'GDPR', 'https://gdpr-info.eu', 10, 4, 4),
(14, 'CDSCO Medical Device Rules 2017', 'MDR2017', 'https://cdsco.gov.in', 11, 1, 2),
(15, 'FSSAI Licensing', 'FSSAI-L', 'https://fssai.gov.in', 12, 2, 2),
(16, 'RBI KYC Master Direction', 'RBI-KYC', 'https://rbi.org.in', 13, 3, 2),
(17, 'DPDP Act 2023', 'DPDP2023', 'https://meity.gov.in', 14, 4, 2);

-- 7. Regulation Versions
INSERT INTO RKMS_Regulation_Version (version_id, regulation_id, version_string, publication_date, effective_date, status) VALUES 
(1, 1, 'v1', '2020-01-01', '2020-01-01', 'ACTIVE'),
(2, 2, 'v1', '2020-01-01', '2020-01-01', 'ACTIVE'),
(3, 3, 'v4.0', '2022-03-31', '2024-03-31', 'ACTIVE'),
(4, 4, 'v2022', '2022-10-01', '2022-10-01', 'ACTIVE'),
(5, 5, 'v1', '2020-01-01', '2020-01-01', 'ACTIVE'),
(6, 6, 'v1', '2003-04-14', '2003-04-14', 'ACTIVE'),
(7, 7, 'v1', '2011-01-04', '2011-01-04', 'ACTIVE'),
(8, 8, 'v1', '2002-07-30', '2002-07-30', 'ACTIVE'),
(9, 9, 'v1', '2020-01-01', '2020-01-01', 'ACTIVE'),
(10, 10, 'v1', '2021-05-26', '2021-05-26', 'ACTIVE'),
(11, 11, 'v1', '2002-01-28', '2002-01-28', 'ACTIVE'),
(12, 12, 'v1', '2015-11-25', '2018-01-13', 'ACTIVE'),
(13, 13, 'v1', '2016-04-27', '2018-05-25', 'ACTIVE'),
(14, 14, 'v2017', '2017-01-01', '2017-01-01', 'ACTIVE'),
(15, 15, 'v2011', '2011-08-01', '2011-08-01', 'ACTIVE'),
(16, 16, 'v2016', '2016-02-25', '2016-02-25', 'ACTIVE'),
(17, 17, 'v2023', '2023-08-11', '2023-08-11', 'ACTIVE');

-- 8. Sections (Dummy Sections)
INSERT INTO RKMS_Section (section_id, version_id, section_number, title) VALUES 
(1, 1, 'S1', 'Compliance'), (2, 2, 'S1', 'Food Safety'), (3, 3, 'S1', 'Data Security'), (4, 4, 'S1', 'ISMS'),
(5, 5, 'S1', 'Clearance'), (6, 6, 'S1', 'BAA'), (7, 7, 'S1', 'Safety Plan'), (8, 8, 'S1', 'Audit'), (9, 9, 'S1', 'Privacy'),
(10, 10, 'S1', 'CE Marking'), (11, 11, 'S1', 'Health Cert'), (12, 12, 'S1', 'Auth'), (13, 13, 'S1', 'DPA'),
(14, 14, 'S1', 'Mfg License'), (15, 15, 'S1', 'FSSAI'), (16, 16, 'S1', 'KYC'), (17, 17, 'S1', 'DPDP');

-- 9. Clauses (Dummy Clauses)
INSERT INTO RKMS_Clause (clause_id, section_id, clause_number, raw_text) VALUES 
(1, 1, 'C1', 'WHO compliance required.'), (2, 2, 'C1', 'Codex certificate required.'), (3, 3, 'C1', 'PCI report required.'), (4, 4, 'C1', 'ISO 27001 required.'),
(5, 5, 'C1', 'FDA 510k required.'), (6, 6, 'C1', 'HIPAA BAA required.'), (7, 7, 'C1', 'FSMA Plan required.'), (8, 8, 'C1', 'SOX Audit required.'), (9, 9, 'C1', 'CCPA Privacy required.'),
(10, 10, 'C1', 'CE Marking required.'), (11, 11, 'C1', 'EFSA Cert required.'), (12, 12, 'C1', 'PSD2 Auth required.'), (13, 13, 'C1', 'GDPR DPA required.'),
(14, 14, 'C1', 'CDSCO Mfg License required.'), (15, 15, 'C1', 'FSSAI License required.'), (16, 16, 'C1', 'RBI KYC required.'), (17, 17, 'C1', 'DPDP Privacy required.');

-- 10. Requirements
INSERT INTO RKMS_Requirement (req_id, clause_id, description) VALUES 
(1, 1, 'Must have WHO certificate.'), (2, 2, 'Must have Codex certificate.'), (3, 3, 'Must have PCI DSS report.'), (4, 4, 'Must have ISO 27001 certificate.'),
(5, 5, 'Must have FDA 510k.'), (6, 6, 'Must have HIPAA BAA.'), (7, 7, 'Must have FSMA Safety Plan.'), (8, 8, 'Must have SOX Audit.'), (9, 9, 'Must have CCPA Privacy Policy.'),
(10, 10, 'Must have CE Marking.'), (11, 11, 'Must have EFSA Cert.'), (12, 12, 'Must have PSD2 Auth.'), (13, 13, 'Must have GDPR DPA.'),
(14, 14, 'Must have CDSCO License.'), (15, 15, 'Must have FSSAI License.'), (16, 16, 'Must have RBI KYC Audit.'), (17, 17, 'Must have DPDP Privacy Policy.');

-- 11. Rules
INSERT INTO RKMS_Rule (rule_id, req_id, rule_name, description, expected_field, validation_type, expected_value, severity, weight, recommendation) VALUES 
(1, 1, 'WHO Certificate Present', 'Checks WHO cert', 'RAW_TEXT', 'CONTAINS', NULL, 'HIGH', 20, 'Upload WHO Certificate.'),
(2, 2, 'Codex Cert Present', 'Checks Codex cert', 'RAW_TEXT', 'CONTAINS', NULL, 'HIGH', 20, 'Upload Codex Food Safety Certificate.'),
(3, 3, 'PCI DSS Audit', 'Checks PCI report', 'RAW_TEXT', 'CONTAINS', NULL, 'HIGH', 20, 'Upload PCI DSS Compliance Report.'),
(4, 4, 'ISO 27001 Certificate Present', 'Checks ISO cert', 'RAW_TEXT', 'CONTAINS', NULL, 'HIGH', 20, 'Upload ISO 27001 Certificate.'),

(5, 5, 'FDA 510(k) Clearance Check', 'Checks FDA 510k', 'RAW_TEXT', 'CONTAINS', NULL, 'HIGH', 20, 'Upload FDA 510(k) Clearance.'),
(6, 6, 'HIPAA BAA Content Check', 'Checks HIPAA BAA', 'RAW_TEXT', 'CONTAINS', NULL, 'HIGH', 20, 'Upload HIPAA BAA.'),
(7, 7, 'FSMA Safety Plan Check', 'Checks FSMA', 'RAW_TEXT', 'CONTAINS', NULL, 'HIGH', 20, 'Upload FSMA Food Safety Plan.'),
(8, 8, 'SOX Audit Report Check', 'Checks SOX', 'RAW_TEXT', 'CONTAINS', NULL, 'HIGH', 20, 'Upload SOX Audit Report.'),
(9, 9, 'CCPA Privacy Policy Check', 'Checks CCPA requirements', 'RAW_TEXT', 'CONTAINS', NULL, 'HIGH', 20, 'Add CCPA requirements to Privacy Policy.'),

(10, 10, 'EU CE Marking Check', 'Checks CE Marking', 'RAW_TEXT', 'CONTAINS', NULL, 'HIGH', 20, 'Upload EU CE Marking Certificate.'),
(11, 11, 'EFSA Cert Check', 'Checks EFSA', 'RAW_TEXT', 'CONTAINS', NULL, 'HIGH', 20, 'Upload EFSA Health Certificate.'),
(12, 12, 'PSD2 Auth Check', 'Checks PSD2', 'RAW_TEXT', 'CONTAINS', NULL, 'HIGH', 20, 'Upload PSD2 Authorization Certificate.'),
(13, 13, 'GDPR DPA Content Check', 'Checks GDPR DPA requirements', 'RAW_TEXT', 'CONTAINS', NULL, 'HIGH', 20, 'Upload GDPR Data Processing Agreement.'),

(14, 14, 'CDSCO License Present', 'Checks CDSCO Mfg license', 'RAW_TEXT', 'CONTAINS', NULL, 'HIGH', 20, 'Upload CDSCO Manufacturing License.'),
(15, 15, 'FSSAI License Present', 'Checks FSSAI License', 'fssaiLicenseNumber', 'REGEX', '^[0-9]{14}$', 'CRITICAL', 50, 'Ensure the FSSAI license is 14 digits.'),
(16, 16, 'RBI KYC Audit Check', 'Checks RBI KYC', 'RAW_TEXT', 'CONTAINS', NULL, 'HIGH', 20, 'Upload RBI KYC Audit Report.'),
(17, 17, 'DPDP Privacy Policy Check', 'Checks DPDP requirements', 'RAW_TEXT', 'CONTAINS', NULL, 'HIGH', 20, 'Add DPDP requirements to Privacy Policy.');

-- 12. Rule Evidence (Maps Rule to Document Type ID)
INSERT INTO RKMS_Rule_Evidence (evidence_id, rule_id, type_id) VALUES 
(1, 1, 1), (2, 2, 2), (3, 3, 3), (4, 4, 4),
(5, 5, 5), (6, 6, 6), (7, 7, 7), (8, 8, 8), (9, 9, 9),
(10, 10, 10), (11, 11, 11), (12, 12, 12), (13, 13, 13),
(14, 14, 14), (15, 15, 15), (16, 16, 16), (17, 17, 17);

-- 12b. Rule Expectations (For OCR CONTAINS)
INSERT INTO RKMS_RULE_EXPECTATION (expectation_id, rule_id, expected_value, is_mandatory) VALUES 
(1, 1, 'who', TRUE), (2, 2, 'codex', TRUE), (3, 3, 'pci', TRUE), (4, 4, 'iso/iec 27001', TRUE),
(5, 5, '510(k)', TRUE), (6, 6, 'hipaa', TRUE), (7, 6, 'business associate', TRUE), (8, 7, 'fsma', TRUE), (9, 8, 'sox', TRUE), (10, 9, 'california', TRUE), (11, 9, 'opt-out', TRUE),
(12, 10, 'ce marking', TRUE), (13, 11, 'efsa', TRUE), (14, 12, 'psd2', TRUE), (15, 13, 'gdpr', TRUE), (16, 13, 'sub-processor', TRUE), (17, 13, 'article 28', TRUE),
(18, 14, 'cdsco', TRUE), (19, 16, 'rbi', TRUE), (20, 16, 'kyc', TRUE), (21, 17, 'data fiduciary', TRUE), (22, 17, 'dpdp', TRUE);


-- 17. Regulation Applicability
INSERT INTO RKMS_REGULATION_APPLICABILITY (regulation_id, field, operator, expected_value, is_mandatory) VALUES
(6, 'stores_personal_data', 'EQUALS', '1', TRUE), -- HIPAA applies if it stores personal data
(9, 'stores_personal_data', 'EQUALS', '1', TRUE), -- CCPA applies if it stores personal data
(13, 'stores_personal_data', 'EQUALS', '1', TRUE), -- GDPR applies if it stores personal data
(13, 'has_privacy_policy', 'EQUALS', '1', TRUE),
(17, 'stores_personal_data', 'EQUALS', '1', TRUE); -- DPDP applies if it stores personal data

-- 18. Rule Preconditions
INSERT INTO RKMS_RULE_PRECONDITION (rule_id, field, operator, expected_value) VALUES
(13, 'has_privacy_policy', 'EQUALS', '1'); -- GDPR DPA Check only applies if Privacy Policy exists

-- 19. Rule Dependencies
-- Rule 13 (GDPR DPA Content Check) could theoretically depend on a basic GDPR rule, 
-- but let's mock an example where Rule 7 depends on Rule 5 (Just for testing NOT_EXECUTED)
INSERT INTO RKMS_RULE_DEPENDENCY (rule_id, depends_on_rule_id) VALUES
(7, 5);

-- 20. Configurations
INSERT INTO RKMS_CONFIGURATION (config_key, config_value, description) VALUES
('OCR_MIN_CONFIDENCE', '60', 'Minimum OCR confidence score to not flag for manual review'),
('LOW_TRUST_THRESHOLD', '60', 'Below this trust score, evidence is considered poor'),
('HIGH_TRUST_THRESHOLD', '85', 'Above this trust score, evidence is considered excellent'),
('STRUCTURE_WARNING_THRESHOLD', '70', 'Below this structure score, flag a warning'),
('MANUAL_REVIEW_THRESHOLD', '80', 'Threshold for mandatory manual review');

-- 21. Authenticity Markers
INSERT INTO RKMS_AUTHENTICITY_MARKER (marker_name, description) VALUES
('Company Name', 'Detection of the company name'),
('Privacy Heading', 'Detection of privacy policy specific headings'),
('Effective Date', 'Detection of an effective or publish date'),
('Version', 'Detection of a document version number'),
('Certificate Number', 'Detection of an official certificate number'),
('Issuer', 'Detection of an issuing organization'),
('Accreditation Body', 'Detection of an accreditation body'),
('QR Code', 'Detection of a QR code'),
('Authority', 'Detection of an issuing authority'),
('License Number', 'Detection of a license number'),
('Seal', 'Detection of an official seal');

-- 22. Authenticity Signals (Mapping)
-- Privacy Policy
INSERT INTO RKMS_DOCUMENT_AUTHENTICITY_SIGNAL (type_id, marker_id, trust_bonus, detection_method, detection_pattern) 
SELECT type_id, (SELECT marker_id FROM RKMS_AUTHENTICITY_MARKER WHERE marker_name = 'Company Name'), 15, 'REGEX', '(?i)(aegis|company|inc|llc)' 
FROM DOCUMENT_TYPE WHERE name = 'Privacy_Policy';

INSERT INTO RKMS_DOCUMENT_AUTHENTICITY_SIGNAL (type_id, marker_id, trust_bonus, detection_method, detection_pattern) 
SELECT type_id, (SELECT marker_id FROM RKMS_AUTHENTICITY_MARKER WHERE marker_name = 'Privacy Heading'), 20, 'REGEX', '(?i)(privacy\\s*policy|data\\s*protection)' 
FROM DOCUMENT_TYPE WHERE name = 'Privacy_Policy';

INSERT INTO RKMS_DOCUMENT_AUTHENTICITY_SIGNAL (type_id, marker_id, trust_bonus, detection_method, detection_pattern) 
SELECT type_id, (SELECT marker_id FROM RKMS_AUTHENTICITY_MARKER WHERE marker_name = 'Effective Date'), 15, 'REGEX', '(?i)(effective\\s*date|last\\s*updated|published)' 
FROM DOCUMENT_TYPE WHERE name = 'Privacy_Policy';

INSERT INTO RKMS_DOCUMENT_AUTHENTICITY_SIGNAL (type_id, marker_id, trust_bonus, detection_method, detection_pattern) 
SELECT type_id, (SELECT marker_id FROM RKMS_AUTHENTICITY_MARKER WHERE marker_name = 'Version'), 10, 'REGEX', '(?i)(version|v\\d+\\.\\d+)' 
FROM DOCUMENT_TYPE WHERE name = 'Privacy_Policy';

-- ISO Certificate
INSERT INTO RKMS_DOCUMENT_AUTHENTICITY_SIGNAL (type_id, marker_id, trust_bonus, detection_method, detection_pattern) 
SELECT type_id, (SELECT marker_id FROM RKMS_AUTHENTICITY_MARKER WHERE marker_name = 'Certificate Number'), 20, 'REGEX', '(?i)(certificate\\s*no|cert\\s*number)' 
FROM DOCUMENT_TYPE WHERE name = 'ISO_27001_Certificate';

INSERT INTO RKMS_DOCUMENT_AUTHENTICITY_SIGNAL (type_id, marker_id, trust_bonus, detection_method, detection_pattern) 
SELECT type_id, (SELECT marker_id FROM RKMS_AUTHENTICITY_MARKER WHERE marker_name = 'Issuer'), 20, 'REGEX', '(?i)(issued\\s*by|certification\\s*body)' 
FROM DOCUMENT_TYPE WHERE name = 'ISO_27001_Certificate';

INSERT INTO RKMS_DOCUMENT_AUTHENTICITY_SIGNAL (type_id, marker_id, trust_bonus, detection_method, detection_pattern) 
SELECT type_id, (SELECT marker_id FROM RKMS_AUTHENTICITY_MARKER WHERE marker_name = 'Accreditation Body'), 15, 'REGEX', '(?i)(accreditation|ukas|anab)' 
FROM DOCUMENT_TYPE WHERE name = 'ISO_27001_Certificate';

INSERT INTO RKMS_DOCUMENT_AUTHENTICITY_SIGNAL (type_id, marker_id, trust_bonus, detection_method, detection_pattern) 
SELECT type_id, (SELECT marker_id FROM RKMS_AUTHENTICITY_MARKER WHERE marker_name = 'QR Code'), 10, 'KEYWORD', 'qr code' 
FROM DOCUMENT_TYPE WHERE name = 'ISO_27001_Certificate';

-- Government License (using Banking_License as a placeholder if Government_License doesn't exist, will just use Banking_License)
INSERT INTO RKMS_DOCUMENT_AUTHENTICITY_SIGNAL (type_id, marker_id, trust_bonus, detection_method, detection_pattern) 
SELECT type_id, (SELECT marker_id FROM RKMS_AUTHENTICITY_MARKER WHERE marker_name = 'Authority'), 25, 'REGEX', '(?i)(government|department\\s*of|ministry)' 
FROM DOCUMENT_TYPE WHERE name = 'Banking_License';

INSERT INTO RKMS_DOCUMENT_AUTHENTICITY_SIGNAL (type_id, marker_id, trust_bonus, detection_method, detection_pattern) 
SELECT type_id, (SELECT marker_id FROM RKMS_AUTHENTICITY_MARKER WHERE marker_name = 'License Number'), 20, 'REGEX', '(?i)(license\\s*no|lic\\s*no)' 
FROM DOCUMENT_TYPE WHERE name = 'Banking_License';

INSERT INTO RKMS_DOCUMENT_AUTHENTICITY_SIGNAL (type_id, marker_id, trust_bonus, detection_method, detection_pattern) 
SELECT type_id, (SELECT marker_id FROM RKMS_AUTHENTICITY_MARKER WHERE marker_name = 'Seal'), 10, 'KEYWORD', 'seal' 
FROM DOCUMENT_TYPE WHERE name = 'Banking_License';

INSERT INTO RKMS_DOCUMENT_AUTHENTICITY_SIGNAL (type_id, marker_id, trust_bonus, detection_method, detection_pattern) 
SELECT type_id, (SELECT marker_id FROM RKMS_AUTHENTICITY_MARKER WHERE marker_name = 'QR Code'), 10, 'KEYWORD', 'qr code' 
FROM DOCUMENT_TYPE WHERE name = 'Banking_License';

-- ==========================================
-- MOCK DATA FOR DASHBOARD
-- ==========================================

INSERT INTO Users (user_id, username, email, password_hash, role) VALUES 
(999, 'Guest User', 'guest@example.com', '$2a$10$w8T9/L5Gq8QO5eB5e3X8QOi1c4xZlK.nU8j1qXlq9q3Pqj9q3Pqj9', 'User') 
ON DUPLICATE KEY UPDATE username=VALUES(username);

INSERT INTO General_User (general_user_id, company_name) VALUES 
(999, 'Guest Enterprise') 
ON DUPLICATE KEY UPDATE company_name=VALUES(company_name);

INSERT INTO Product (product_id, product_name, category, price, region_id, stores_personal_data, owner_id) VALUES 
(101, 'Aegis Medical Scanner V2', 'Medical Device', 15000, 1, 1, NULL),
(102, 'CloudFin Core Platform', 'FinTech', 450, 3, 1, NULL),
(103, 'Organic Protein Blend', 'Food', 45.99, 4, 0, NULL),
(104, 'HR Management Suite', 'Software', 120, 2, 1, NULL),
(105, 'IoT Pacemaker Monitor', 'Medical Device', 8500, 3, 1, NULL),
(106, 'Payment Gateway API', 'FinTech', 299, 4, 1, NULL),
(107, 'Vegan Energy Bars (Box)', 'Food', 24.50, 1, 0, NULL),
(108, 'CRM Enterprise Cloud', 'Software', 500, 3, 1, NULL)
ON DUPLICATE KEY UPDATE product_name=VALUES(product_name);

INSERT INTO Compliance_Report (report_id, product_id, score, status, timestamp) VALUES 
(101, 101, 98, 'COMPLIANT', CURRENT_TIMESTAMP - INTERVAL 5 DAY),
(102, 102, 92, 'COMPLIANT', CURRENT_TIMESTAMP - INTERVAL 12 DAY),
(103, 103, 89, 'COMPLIANT', CURRENT_TIMESTAMP - INTERVAL 18 DAY),
(104, 104, 45, 'NON_COMPLIANT', CURRENT_TIMESTAMP - INTERVAL 2 DAY),
(105, 105, 30, 'NON_COMPLIANT', CURRENT_TIMESTAMP - INTERVAL 25 DAY),
(106, 106, 75, 'PARTIALLY_COMPLIANT', CURRENT_TIMESTAMP - INTERVAL 40 DAY),
(107, 107, 72, 'PARTIALLY_COMPLIANT', CURRENT_TIMESTAMP - INTERVAL 55 DAY),
(108, 108, 0, 'PENDING', CURRENT_TIMESTAMP - INTERVAL 1 DAY)
ON DUPLICATE KEY UPDATE status=VALUES(status);

INSERT INTO Sale (sale_id, user_id, total_amount, sale_date, region_id) VALUES 
(1001, 999, 15000, CURRENT_TIMESTAMP - INTERVAL 2 DAY, 1),
(1002, 999, 450, CURRENT_TIMESTAMP - INTERVAL 5 DAY, 3),
(1003, 999, 45.99, CURRENT_TIMESTAMP - INTERVAL 10 DAY, 4),
(1004, 999, 120, CURRENT_TIMESTAMP - INTERVAL 12 DAY, 2),
(1005, 999, 30000, CURRENT_TIMESTAMP - INTERVAL 15 DAY, 1),
(1006, 999, 450, CURRENT_TIMESTAMP - INTERVAL 18 DAY, 3),
(1007, 999, 91.98, CURRENT_TIMESTAMP - INTERVAL 22 DAY, 4),
(1008, 999, 240, CURRENT_TIMESTAMP - INTERVAL 25 DAY, 2),
(1009, 999, 15000, CURRENT_TIMESTAMP - INTERVAL 30 DAY, 1),
(1010, 999, 900, CURRENT_TIMESTAMP - INTERVAL 35 DAY, 3),
(1011, 999, 45.99, CURRENT_TIMESTAMP - INTERVAL 42 DAY, 4),
(1012, 999, 360, CURRENT_TIMESTAMP - INTERVAL 45 DAY, 2),
(1013, 999, 15000, CURRENT_TIMESTAMP - INTERVAL 50 DAY, 1),
(1014, 999, 450, CURRENT_TIMESTAMP - INTERVAL 55 DAY, 3),
(1015, 999, 137.97, CURRENT_TIMESTAMP - INTERVAL 62 DAY, 4),
(1016, 999, 120, CURRENT_TIMESTAMP - INTERVAL 65 DAY, 2),
(1017, 999, 45000, CURRENT_TIMESTAMP - INTERVAL 70 DAY, 1),
(1018, 999, 1350, CURRENT_TIMESTAMP - INTERVAL 75 DAY, 3),
(1019, 999, 45.99, CURRENT_TIMESTAMP - INTERVAL 82 DAY, 4),
(1020, 999, 600, CURRENT_TIMESTAMP - INTERVAL 85 DAY, 2),
(1021, 999, 15000, CURRENT_TIMESTAMP - INTERVAL 90 DAY, 1),
(1022, 999, 450, CURRENT_TIMESTAMP - INTERVAL 95 DAY, 3),
(1023, 999, 91.98, CURRENT_TIMESTAMP - INTERVAL 102 DAY, 4),
(1024, 999, 120, CURRENT_TIMESTAMP - INTERVAL 105 DAY, 2),
(1025, 999, 15000, CURRENT_TIMESTAMP - INTERVAL 110 DAY, 1),
(1026, 999, 900, CURRENT_TIMESTAMP - INTERVAL 115 DAY, 3),
(1027, 999, 45.99, CURRENT_TIMESTAMP - INTERVAL 120 DAY, 4)
ON DUPLICATE KEY UPDATE total_amount=VALUES(total_amount);

INSERT INTO Sale_Product (sale_id, product_id, quantity, unit_price) VALUES 
(1001, 101, 1, 15000), (1002, 102, 1, 450), (1003, 103, 1, 45.99), (1004, 104, 1, 120),
(1005, 101, 2, 15000), (1006, 102, 1, 450), (1007, 103, 2, 45.99), (1008, 104, 2, 120),
(1009, 101, 1, 15000), (1010, 102, 2, 450), (1011, 103, 1, 45.99), (1012, 104, 3, 120),
(1013, 101, 1, 15000), (1014, 102, 1, 450), (1015, 103, 3, 45.99), (1016, 104, 1, 120),
(1017, 101, 3, 15000), (1018, 102, 3, 450), (1019, 103, 1, 45.99), (1020, 104, 5, 120),
(1021, 101, 1, 15000), (1022, 102, 1, 450), (1023, 103, 2, 45.99), (1024, 104, 1, 120),
(1025, 101, 1, 15000), (1026, 102, 2, 450), (1027, 103, 1, 45.99)
ON DUPLICATE KEY UPDATE quantity=VALUES(quantity);
