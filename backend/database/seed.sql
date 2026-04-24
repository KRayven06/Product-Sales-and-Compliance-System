-- Initial Data Seed for MySQL
-- Product Sales & Compliance System (DBMS Project)

USE complyai_db;

-- Clear existing data if any (since this seed might be run directly)
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE Audit_Log;
TRUNCATE TABLE Compliance_Detail;
TRUNCATE TABLE Compliance_Regulation;
TRUNCATE TABLE Sale_Product;
TRUNCATE TABLE Sale;
TRUNCATE TABLE Product;
TRUNCATE TABLE General_User;
TRUNCATE TABLE Administrator;
TRUNCATE TABLE Users;
TRUNCATE TABLE Region;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Insert Regions
INSERT INTO Region (region_id, region_name) VALUES
(1, 'India'),
(2, 'USA'),
(3, 'Europe');

-- 2. Insert Users (Admins and General Users)
INSERT INTO Users (user_id, username, email, password_hash, role) VALUES
(1, 'admin_super', 'admin@comply.ai', 'hashed_pw_admin1', 'Admin'),
(2, 'vendor_tech', 'tech@globaltrade.com', 'hashed_pw_user1', 'User'),
(3, 'vendor_health', 'medical@careplus.com', 'hashed_pw_user2', 'User');

-- 3. Insert Administrator (Subtype)
INSERT INTO Administrator (admin_id, department) VALUES
(1, 'Global Compliance Oversight');

-- 4. Insert General_User (Subtype)
INSERT INTO General_User (general_user_id, company_name) VALUES
(2, 'Global Trade Inc.'),
(3, 'CarePlus Solutions');

-- 5. Insert Products
INSERT INTO Product (product_id, product_name, description, price) VALUES
(1, 'Spicy Masala Mix', 'Packaged food seasoning.', 5.99),       -- Food
(2, 'Surgical Masks', 'N95 Medical grade healthcare masks.', 15.50), -- Healthcare
(3, 'Smart Toaster', 'IoT enabled kitchen appliance.', 45.00);    -- Appliance

-- 6. Insert Sales
INSERT INTO Sale (sale_id, user_id, total_amount, region_id) VALUES
(1, 2, 59.90, 1), -- Sold Masala in India
(2, 3, 155.00, 2), -- Sold Masks in USA
(3, 2, 90.00, 3); -- Sold Toasters in Europe

-- 7. Insert Sale_Product (Many-to-Many mapping)
INSERT INTO Sale_Product (sale_id, product_id, quantity, unit_price) VALUES
(1, 1, 10, 5.99),
(2, 2, 10, 15.50),
(3, 3, 2, 45.00);

-- 8. Insert Compliance Regulations
-- 1=India, 2=USA, 3=Europe
INSERT INTO Compliance_Regulation (regulation_id, regulation_name, description, region_id) VALUES
(1, 'FSSAI Standards', 'Food safety and standards authority regulations.', 1),
(2, 'FDA Approval', 'Federal Drug Administration health equipment standards.', 2),
(3, 'CE Marking', 'Conformité Européenne appliance safety requirements.', 3);

-- 9. Insert Compliance Details
INSERT INTO Compliance_Detail (product_id, regulation_id, status, notes) VALUES
(1, 1, 'COMPLIANT', 'Cleared all food safety standards.'),
(2, 2, 'PENDING', 'Awaiting laboratory test results.'),
(3, 3, 'NON_COMPLIANT', 'Failed electrical safety insulation test.');

-- 10. Insert Sample Audit Logs
-- (Product inserts inherently trigger the Audit_Log, but we can manually seed historical actions too)
INSERT INTO Audit_Log (action_type, table_name, record_id, details) VALUES
('MANUAL_REVIEW', 'Compliance_Detail', 3, 'Admin flagged Smart Toaster as NON_COMPLIANT due to voltage issue.'),
('DOCUMENT_UPLOAD', 'Product', 2, 'Vendor uploaded FDA application forms.');
