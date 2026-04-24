-- ============================================================
-- ComplyAI Demo Seed Data
-- Rich dataset for populated dashboard, charts, and tables
-- ============================================================

USE complyai_db;

-- Clear existing data
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE Audit_Log;
TRUNCATE TABLE Compliance_Detail;
TRUNCATE TABLE Compliance_Rule;
TRUNCATE TABLE Compliance_Regulation;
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
(3, 'Europe'),
(4, 'Southeast Asia'),
(5, 'Middle East');

-- ========== 2. USERS ==========
INSERT INTO Users (user_id, username, email, password_hash, role) VALUES
(1, 'admin_super', 'admin@complyai.com', 'hashed_pw_admin1', 'Admin'),
(2, 'vendor_tech', 'tech@globaltrade.com', 'hashed_pw_user1', 'User'),
(3, 'vendor_health', 'medical@careplus.com', 'hashed_pw_user2', 'User'),
(4, 'vendor_food', 'ops@freshfoods.in', 'hashed_pw_user3', 'User'),
(5, 'vendor_soft', 'dev@cloudapps.eu', 'hashed_pw_user4', 'User');

INSERT INTO Administrator (admin_id, department) VALUES
(1, 'Global Compliance Oversight');

INSERT INTO General_User (general_user_id, company_name) VALUES
(2, 'Global Trade Inc.'),
(3, 'CarePlus Solutions'),
(4, 'Fresh Foods India'),
(5, 'CloudApps Europe');

-- ========== 3. REGULATIONS & RULES ==========
INSERT INTO Compliance_Regulation (regulation_id, regulation_name, description, region_id) VALUES
(1, 'FSSAI Standards', 'Food safety and standards authority regulations for India.', 1),
(2, 'FDA Approval', 'Federal Drug Administration health equipment standards.', 2),
(3, 'CE Marking', 'Conformité Européenne appliance safety requirements.', 3),
(4, 'GDPR Privacy Law', 'General Data Protection Regulation for software.', 3),
(5, 'BIS Certification', 'Bureau of Indian Standards for electronics.', 1),
(6, 'ASEAN Trade Policy', 'Southeast Asia consumer product import rules.', 4),
(7, 'GCC Product Safety', 'Gulf Cooperation Council product safety compliance.', 5);

INSERT INTO Compliance_Rule (regulation_id, rule_name, condition_type, condition_value, severity, description) VALUES
(1, 'Requires Expiry Date', 'category', 'Food', 'HIGH', 'Food items must have an expiry date.'),
(2, 'Medical Device Review', 'category', 'Healthcare', 'CRITICAL', 'Healthcare products require FDA lab review.'),
(3, 'Price Dumping Limit', 'price_limit', '100.00', 'MEDIUM', 'Appliances over €100 face extra tariff checks.'),
(4, 'Data Consent Requirement', 'category', 'Software', 'CRITICAL', 'Software storing personal data must capture user consent.'),
(5, 'BIS Quality Mark', 'category', 'Electronics', 'HIGH', 'Electronics sold in India must have BIS mark.'),
(6, 'ASEAN Label Compliance', 'category', 'Food', 'MEDIUM', 'Packaged food must have dual-language labels in SEA.'),
(7, 'GCC Import Certificate', 'category', 'Healthcare', 'HIGH', 'Healthcare imports require GCC certificate of conformity.');

-- ========== 4. PRODUCTS (Trigger auto-evaluates compliance) ==========

-- COMPLIANT: Food with expiry date in India
INSERT INTO Product (product_id, product_name, description, category, expiry_date, price, region_id, has_expiry_date, has_user_consent, stores_personal_data, has_return_policy) VALUES
(1, 'Spicy Masala Mix', 'Premium packaged food seasoning blend.', 'Food', '2027-12-31', 5.99, 1, TRUE, FALSE, FALSE, TRUE);

-- NON_COMPLIANT: Food WITHOUT expiry date
INSERT INTO Product (product_id, product_name, description, category, expiry_date, price, region_id, has_expiry_date, has_user_consent, stores_personal_data, has_return_policy) VALUES
(2, 'Unlabeled Snack Bar', 'Mystery food item with no labeling.', 'Food', NULL, 2.50, 1, FALSE, FALSE, FALSE, FALSE);

-- PENDING: Healthcare product
INSERT INTO Product (product_id, product_name, description, category, expiry_date, price, region_id, has_expiry_date, has_user_consent, stores_personal_data, has_return_policy) VALUES
(3, 'Surgical N95 Masks', 'Medical grade respiratory masks.', 'Healthcare', NULL, 15.50, 2, FALSE, FALSE, FALSE, TRUE);

-- NON_COMPLIANT: Appliance over price limit in Europe
INSERT INTO Product (product_id, product_name, description, category, expiry_date, price, region_id, has_expiry_date, has_user_consent, stores_personal_data, has_return_policy) VALUES
(4, 'Smart Toaster Pro', 'IoT-enabled kitchen appliance with WiFi.', 'Appliance', NULL, 189.99, 3, FALSE, FALSE, FALSE, TRUE);

-- COMPLIANT: Software with consent
INSERT INTO Product (product_id, product_name, description, category, expiry_date, price, region_id, has_expiry_date, has_user_consent, stores_personal_data, has_return_policy) VALUES
(5, 'ComplyAI Platform', 'Enterprise compliance management SaaS.', 'Software', NULL, 499.00, 3, FALSE, TRUE, TRUE, TRUE);

-- NON_COMPLIANT: Software stores data without consent (GDPR violation)
INSERT INTO Product (product_id, product_name, description, category, expiry_date, price, region_id, has_expiry_date, has_user_consent, stores_personal_data, has_return_policy) VALUES
(6, 'DataHarvest Tracker', 'Analytics tool that collects browser data.', 'Software', NULL, 0.00, 3, FALSE, FALSE, TRUE, FALSE);

-- COMPLIANT: Electronics with BIS mark in India
INSERT INTO Product (product_id, product_name, description, category, expiry_date, price, region_id, has_expiry_date, has_user_consent, stores_personal_data, has_return_policy) VALUES
(7, 'Quantum Processor X1', 'High-performance compute chip.', 'Electronics', NULL, 299.00, 1, FALSE, FALSE, FALSE, TRUE);

-- COMPLIANT: Food with expiry in SEA
INSERT INTO Product (product_id, product_name, description, category, expiry_date, price, region_id, has_expiry_date, has_user_consent, stores_personal_data, has_return_policy) VALUES
(8, 'Thai Coconut Oil', 'Organic cold-pressed cooking oil.', 'Food', '2028-06-15', 12.99, 4, TRUE, FALSE, FALSE, TRUE);

-- NON_COMPLIANT: Healthcare in Middle East without cert
INSERT INTO Product (product_id, product_name, description, category, expiry_date, price, region_id, has_expiry_date, has_user_consent, stores_personal_data, has_return_policy) VALUES
(9, 'Portable ECG Monitor', 'Wearable cardiac monitoring device.', 'Healthcare', NULL, 349.00, 5, FALSE, FALSE, FALSE, FALSE);

-- COMPLIANT: Affordable appliance in Europe (under price limit)
INSERT INTO Product (product_id, product_name, description, category, expiry_date, price, region_id, has_expiry_date, has_user_consent, stores_personal_data, has_return_policy) VALUES
(10, 'LED Desk Lamp', 'Energy-efficient workspace lamp.', 'Appliance', NULL, 45.00, 3, FALSE, FALSE, FALSE, TRUE);

-- NON_COMPLIANT: Food in India without expiry
INSERT INTO Product (product_id, product_name, description, category, expiry_date, price, region_id, has_expiry_date, has_user_consent, stores_personal_data, has_return_policy) VALUES
(11, 'Bulk Rice Pack', 'Unbranded loose grain packaging.', 'Food', NULL, 8.00, 1, FALSE, FALSE, FALSE, FALSE);

-- COMPLIANT: Software with consent in Europe
INSERT INTO Product (product_id, product_name, description, category, expiry_date, price, region_id, has_expiry_date, has_user_consent, stores_personal_data, has_return_policy) VALUES
(12, 'SecureVault VPN', 'Privacy-focused VPN service.', 'Software', NULL, 9.99, 3, FALSE, TRUE, TRUE, TRUE);

-- ========== 5. SALES (Spread across dates for chart data) ==========
INSERT INTO Sale (sale_id, user_id, total_amount, sale_date, region_id) VALUES
(1, 2, 59.90, '2026-04-01 09:30:00', 1),
(2, 3, 155.00, '2026-04-03 14:15:00', 2),
(3, 2, 379.98, '2026-04-05 10:00:00', 3),
(4, 4, 64.95, '2026-04-07 11:45:00', 4),
(5, 2, 299.00, '2026-04-09 16:20:00', 1),
(6, 5, 499.00, '2026-04-10 08:30:00', 3),
(7, 3, 349.00, '2026-04-12 13:00:00', 5),
(8, 4, 29.97, '2026-04-14 10:30:00', 1),
(9, 2, 89.94, '2026-04-16 15:00:00', 3),
(10, 5, 49.95, '2026-04-18 09:00:00', 3),
(11, 2, 119.80, '2026-04-19 11:30:00', 1),
(12, 3, 93.00, '2026-04-20 14:00:00', 2),
(13, 4, 38.97, '2026-04-21 16:45:00', 4),
(14, 2, 598.00, '2026-04-22 10:15:00', 1),
(15, 5, 45.00, '2026-04-23 12:00:00', 3),
(16, 3, 31.00, '2026-04-24 09:00:00', 2);

-- ========== 6. SALE_PRODUCT (Multiple items per sale) ==========
INSERT INTO Sale_Product (sale_id, product_id, quantity, unit_price) VALUES
(1, 1, 10, 5.99),
(2, 3, 10, 15.50),
(3, 4, 2, 189.99),
(4, 8, 5, 12.99),
(5, 7, 1, 299.00),
(6, 5, 1, 499.00),
(7, 9, 1, 349.00),
(8, 1, 5, 5.99),
(9, 10, 2, 45.00),
(10, 12, 5, 9.99),
(11, 1, 20, 5.99),
(12, 3, 6, 15.50),
(13, 8, 3, 12.99),
(14, 7, 2, 299.00),
(15, 10, 1, 45.00),
(16, 3, 2, 15.50);

-- ========== 7. ADDITIONAL AUDIT LOGS (Historical actions) ==========
INSERT INTO Audit_Log (action_type, table_name, record_id, details, action_timestamp) VALUES
('MANUAL_REVIEW', 'Compliance_Detail', 4, 'Admin flagged Smart Toaster Pro for CE tariff violation.', '2026-04-02 10:00:00'),
('DOCUMENT_UPLOAD', 'Product', 3, 'Vendor uploaded FDA application for Surgical N95 Masks.', '2026-04-03 11:30:00'),
('UPDATE', 'Compliance_Detail', 6, 'DataHarvest Tracker GDPR violation confirmed — consent missing.', '2026-04-05 09:15:00'),
('MANUAL_REVIEW', 'Compliance_Detail', 9, 'Portable ECG Monitor flagged: missing GCC import certificate.', '2026-04-08 14:00:00'),
('INSERT', 'Sale', 5, 'New sale recorded: Quantum Processor X1 to Global Trade Inc.', '2026-04-09 16:25:00'),
('UPDATE', 'Product', 5, 'ComplyAI Platform price updated from $450 to $499.', '2026-04-10 08:00:00'),
('MANUAL_REVIEW', 'Compliance_Detail', 2, 'Unlabeled Snack Bar: FSSAI non-compliance confirmed — no expiry.', '2026-04-12 10:30:00'),
('INSERT', 'Sale', 10, 'Bulk order: SecureVault VPN x5 licenses to CloudApps Europe.', '2026-04-18 09:05:00'),
('DELETE', 'Product', 99, 'Test product "Debug Widget" removed after QA.', '2026-04-20 16:00:00'),
('UPDATE', 'Compliance_Detail', 11, 'Bulk Rice Pack: FSSAI violation — mandatory expiry date missing.', '2026-04-22 11:00:00');

SELECT 'Seed data loaded successfully!' AS status;
