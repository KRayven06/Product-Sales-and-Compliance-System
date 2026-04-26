-- ============================================================
-- ComplyAI Demo Seed Data
-- Updated for Dynamic Category/Region Logic
-- ============================================================

USE complyai_db;

-- Clear existing data
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE Audit_Log;
TRUNCATE TABLE Compliance_Detail;
TRUNCATE TABLE Compliance_Rule;
TRUNCATE TABLE Legal_Knowledge;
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

-- ========== 3. LEGAL KNOWLEDGE & RULES ==========
INSERT INTO Legal_Knowledge 
(law_id, law_name, region, category, article, topic, requirement, violation_conditions, severity, engineering_fix, citation) 
VALUES
(1, 'GDPR', 'Europe', 'SaaS', 'Article 6', 'Data Privacy', 'User consent required before collecting personal data.', '{"condition": "collectsPersonalData == true && hasUserConsent == false"}', 'CRITICAL', 'Implement a mandatory consent checkbox on the product interface and store consent logs.', '"Processing shall be lawful only if the data subject has given consent."'),
(2, 'EU AI Act', 'Europe', 'SaaS', 'Title III', 'AI Systems', 'High-risk AI systems must have human oversight (Human Review).', '{"condition": "usesAiDecisionMaking == true && humanReviewAI == false"}', 'CRITICAL', 'Implement a human-in-the-loop oversight mechanism for automated AI decisions.', '"High-risk AI systems shall be designed and developed in such a way to ensure that their operation is sufficiently transparent."'),
(3, 'DPDP Act', 'India', 'SaaS', 'Section 5', 'Data Protection', 'Notice and consent needed for digital personal data processing.', '{"condition": "collectsPersonalData == true && consentBeforeStoring == false"}', 'CRITICAL', 'Update privacy policy to DPDP standards and add a verifiable consent mechanism.', '"A Data Fiduciary may process personal data of a Data Principal only in accordance with the provisions of this Act."'),
(4, 'CCPA', 'USA', 'SaaS', 'Section 1798.120', 'Consumer Privacy', 'Must allow users to opt-out of data selling.', '{"condition": "sharedWithThirdParties == true && optOutDataSelling == false"}', 'HIGH', 'Implement a "Do Not Sell My Personal Information" link and respect global opt-out signals.', '"A consumer shall have the right, at any time, to direct a business that sells personal information about the consumer to third parties not to sell the consumer’s personal information."'),
(5, 'RBI Guidelines', 'India', 'Fintech', 'Master Circular', 'Fintech', 'KYC is mandatory for financial transaction products.', '{"condition": "category == \'Fintech\' && kycImplemented == false"}', 'CRITICAL', 'Implement RBI-compliant KYC/e-KYC workflows.', '"Regulated Entities shall ensure KYC of all customers."'),
(6, 'FSSAI Standards', 'India', 'Food', 'Section 24', 'Food Safety', 'Food products must have FSSAI certification and clear labelling.', '{"condition": "category == \'Food\' && fssaiCertification == false"}', 'CRITICAL', 'Obtain FSSAI license and display certification number on packaging.', '"No person shall manufacture, distribute, sell or expose for sale any article of food which is unsafe."'),
(7, 'FDA Regulations', 'USA', 'Food', 'FSMA', 'Food Safety', 'Food facilities must be registered with the FDA.', '{"condition": "category == \'Food\' && fdaRegistration == false"}', 'CRITICAL', 'Register food facility with FDA and ensure nutritional labelling compliance.', '"The FDA has the authority to oversee the safety of food."'),
(8, 'PCI-DSS', 'USA', 'Fintech', 'Standard 1.1', 'Fintech', 'Payment data must be handled securely with encryption and logs.', '{"condition": "handlesCardPaymentInfo == true && (pciDssCompliance == false || transactionsEncrypted == false)"}', 'CRITICAL', 'Implement PCI-DSS compliant payment processing and end-to-end encryption.', '"Maintain a firewall configuration to protect cardholder data."'),
(9, 'EFSA Food Safety', 'Europe', 'Food', 'Regulation 178/2002', 'Food Safety', 'Food products must comply with EFSA standards for labeling, traceability, and additives.', '{"condition": "category == \'Food\' && (efsaCompliance == false || allergensLabeled == false || additivesApproved == false)"}', 'CRITICAL', 'Ensure all additives are EU-approved and allergens are clearly labeled according to Regulation 1169/2011.', '"Food shall not be placed on the market if it is unsafe."'),
(10, 'EU Alcohol Labeling', 'Europe', 'Food', 'Directive 2011/64/EU', 'Food Safety', 'Alcoholic beverages must state alcohol percentage and implement age restrictions.', '{"condition": "containsAlcohol == true && (alcoholPercentageMentioned == false || ageRestrictionsApplied == false)"}', 'CRITICAL', 'Update labels to include ABV percentage and implement mandatory age verification for sales.', '"Alcoholic beverages shall be clearly labeled with alcohol content and age restrictions."'),
(11, 'PSD2 Compliance', 'Europe', 'Fintech', 'Directive 2015/2366', 'Fintech', 'Payment services must implement PSD2 and Strong Customer Authentication (SCA).', '{"condition": "category == \'Fintech\' && (psd2Compliance == false || strongCustomerAuthentication == false)"}', 'CRITICAL', 'Implement SCA (MFA) for all electronic payments and comply with PSD2 API requirements.', '"Member States shall ensure that a payment service provider applies strong customer authentication."'),
(12, 'EU MDR', 'Europe', 'Healthcare', 'Regulation 2017/745', 'Healthcare', 'Medical devices must comply with EU MDR standards for safety and clinical validation.', '{"condition": "category == \'Healthcare\' && isMedicalDevice == true && (mdrCompliance == false || safetyClinicalValidation == false)"}', 'CRITICAL', 'Obtain CE marking under MDR and complete clinical evaluation reports.', '"The MDR ensures a high level of safety and quality for medical devices."'),
(13, 'CDSCO Guidelines', 'India', 'Healthcare', 'Drugs and Cosmetics Act', 'Healthcare', 'Medical products in India must be approved by CDSCO.', '{"condition": "category == \'Healthcare\' && (cdscoCompliance == false || medicalProductApproved == false)"}', 'CRITICAL', 'Register product with CDSCO and obtain necessary manufacturing/import licenses.', '"The CDSCO is the central drug authority in India."'),
(14, 'HIPAA Compliance', 'USA', 'Healthcare', 'Privacy Rule', 'Healthcare', 'Health data must be protected under HIPAA standards with secure storage and access control.', '{"condition": "category == \'Healthcare\' && (hipaaCompliance == false || secureStorageAccessControl == false || dataEncrypted == false)"}', 'CRITICAL', 'Implement HIPAA-compliant encryption, access controls, and business associate agreements.', '"The HIPAA Privacy Rule establishes national standards to protect individuals medical records."');

INSERT INTO Compliance_Rule 
(rule_id, law_id, condition_expression, severity, description) 
VALUES
(1, 1, 'collectsPersonalData === true && hasUserConsent === false', 'CRITICAL', 'Flags products collecting personal data without consent under GDPR.'),
(2, 2, 'usesAiDecisionMaking === true && humanReviewAI === false', 'CRITICAL', 'Flags AI systems without human oversight under EU AI Act.'),
(3, 3, 'collectsPersonalData === true && consentBeforeStoring === false', 'CRITICAL', 'Flags products storing personal data without consent under DPDP Act.'),
(4, 4, 'sharedWithThirdParties === true && optOutDataSelling === false', 'HIGH', 'Flags data sharing without opt-out under CCPA.'),
(5, 5, 'category === "Fintech" && kycImplemented === false', 'CRITICAL', 'Flags Fintech products without KYC under RBI guidelines.'),
(6, 6, 'category === "Food" && fssaiCertification === false', 'CRITICAL', 'Flags food products without FSSAI certification.'),
(7, 7, 'category === "Food" && fdaRegistration === false', 'CRITICAL', 'Flags food products without FDA registration.'),
(8, 8, 'handlesCardPaymentInfo === true && (pciDssCompliance === false || transactionsEncrypted === false)', 'CRITICAL', 'Flags insecure payment handling under PCI-DSS.'),
(9, 9, 'category === "Food" && (efsaCompliance === false || allergensLabeled === false || additivesApproved === false)', 'CRITICAL', 'Flags food products violating EFSA labeling or additive standards.'),
(10, 10, 'containsAlcohol === true && (alcoholPercentageMentioned === false || ageRestrictionsApplied === false)', 'CRITICAL', 'Flags alcoholic products missing percentage or age verification under EU law.'),
(11, 11, 'category === "Fintech" && (psd2Compliance === false || strongCustomerAuthentication === false)', 'CRITICAL', 'Flags Fintech products violating PSD2 or SCA requirements.'),
(12, 12, 'category === "Healthcare" && isMedicalDevice === true && (mdrCompliance === false || safetyClinicalValidation === false)', 'CRITICAL', 'Flags medical devices violating EU MDR safety standards.'),
(13, 13, 'category === "Healthcare" && (cdscoCompliance === false || medicalProductApproved === false)', 'CRITICAL', 'Flags healthcare products violating India CDSCO approval requirements.'),
(14, 14, 'category === "Healthcare" && (hipaaCompliance === false || secureStorageAccessControl === false || dataEncrypted === false)', 'CRITICAL', 'Flags healthcare products violating USA HIPAA data privacy standards.');

-- ========== 4. PRODUCTS ==========

-- 1. COMPLIANT (SaaS, India)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(1, 'HireSense AI', 'AI recruitment', 'SaaS', 299.00, 1, '2026-03-01 10:00:00', '{"collectsPersonalData": true, "consentBeforeStoring": true}');

-- 2. NON_COMPLIANT (Food, USA)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(2, 'Quick Brew', 'Coffee', 'Food', 12.50, 2, '2026-03-02 11:00:00', '{"fdaRegistration": false}');

-- 3. PENDING (Hardware, Europe) -> category 'Hardware', region 3 (Europe) -> NO RULES
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(3, 'Smart Widget', 'IoT Device', 'Hardware', 45.00, 3, '2026-03-05 09:30:00', '{}');

-- 4. COMPLIANT (Healthcare, USA)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(4, 'CareMonitor', 'Remote patient', 'Healthcare', 89.00, 2, '2026-03-08 14:00:00', '{"hipaaCompliance": true, "secureStorageAccessControl": true, "dataEncrypted": true}');

-- 5. NON_COMPLIANT (Fintech, India)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(5, 'SwiftPay', 'Payment gateway', 'Fintech', 150.00, 1, '2026-03-10 15:20:00', '{"kycImplemented": false}');

-- 6. COMPLIANT (Food, Europe)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(6, 'EuroSnack', 'Chips', 'Food', 3.50, 3, '2026-03-12 16:45:00', '{"efsaCompliance": true, "allergensLabeled": true, "additivesApproved": true}');

-- 7. NON_COMPLIANT (SaaS, Europe)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(7, 'AutoLawyer AI', 'Legal AI', 'SaaS', 49.99, 3, '2026-03-15 10:15:00', '{"collectsPersonalData": true, "hasUserConsent": true, "usesAiDecisionMaking": true, "humanReviewAI": false}');

-- 8. COMPLIANT (Fintech, USA)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(8, 'SecureTrade', 'Stock broker', 'Fintech', 20.00, 2, '2026-03-18 11:10:00', '{"handlesCardPaymentInfo": true, "pciDssCompliance": true, "transactionsEncrypted": true}');

-- 9. NON_COMPLIANT_WARNING (SaaS, USA)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(9, 'CloudSync', 'Storage', 'SaaS', 9.99, 2, '2026-03-20 12:30:00', '{"sharedWithThirdParties": true, "optOutDataSelling": false}');

-- 10. NON_COMPLIANT (Healthcare, India)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(10, 'HealthBot', 'Diagnosis app', 'Healthcare', 15.00, 1, '2026-03-22 09:00:00', '{"cdscoCompliance": false, "medicalProductApproved": false}');

-- 11. COMPLIANT (Food, India)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(11, 'SpiceMix', 'Spices', 'Food', 5.00, 1, '2026-03-25 08:45:00', '{"fssaiCertification": true}');

-- 12. PENDING (Toys, USA)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(12, 'HoverBall', 'Toy', 'Toys', 25.00, 2, '2026-03-28 14:20:00', '{}');

-- 13. COMPLIANT (Healthcare, Europe)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(13, 'MediScan', 'MRI software', 'Healthcare', 5000.00, 3, '2026-04-01 10:05:00', '{"isMedicalDevice": true, "mdrCompliance": true, "safetyClinicalValidation": true}');

-- 14. NON_COMPLIANT (Food, Europe)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(14, 'PartyDrink', 'Alcohol mix', 'Food', 18.00, 3, '2026-04-05 16:30:00', '{"efsaCompliance": true, "allergensLabeled": true, "additivesApproved": true, "containsAlcohol": true, "alcoholPercentageMentioned": false}');

-- 15. COMPLIANT (Fintech, Europe)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(15, 'EuroPay', 'Digital wallet', 'Fintech', 0.00, 3, '2026-04-08 11:55:00', '{"psd2Compliance": true, "strongCustomerAuthentication": true}');

-- 16. NON_COMPLIANT (SaaS, India)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(16, 'DataMine', 'Analytics', 'SaaS', 199.00, 1, '2026-04-12 13:40:00', '{"collectsPersonalData": true, "consentBeforeStoring": false}');

-- 17. COMPLIANT (Healthcare, India)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(17, 'CureAll', 'Medicine', 'Healthcare', 12.00, 1, '2026-04-15 09:15:00', '{"cdscoCompliance": true, "medicalProductApproved": true}');

-- 18. COMPLIANT (Food, USA)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, created_at, extended_compliance_data) VALUES
(18, 'BurgerPack', 'Frozen food', 'Food', 8.50, 2, '2026-04-18 10:25:00', '{"fdaRegistration": true}');


-- ========== 5. COMPLIANCE DETAILS ==========
INSERT INTO Compliance_Detail (product_id, rule_id, status, notes, analyst_findings, critic_validation, judge_verdict, confidence_score) VALUES
(1, 3, 'COMPLIANT', 'collectsPersonalData === true && consentBeforeStoring === false', 'No violation detected.', 'Validation confirmed compliance.', 'FINAL VERDICT: COMPLIANT.', 100.00),
(2, 7, 'NON_COMPLIANT', 'category === "Food" && fdaRegistration === false', 'Detected potential violation.', 'Verified violation.', 'FINAL VERDICT: NON_COMPLIANT.', 0.00),
(4, 14, 'COMPLIANT', 'category === "Healthcare" && (hipaaCompliance === false || secureStorageAccessControl === false || dataEncrypted === false)', 'No violation detected.', 'Validation confirmed compliance.', 'FINAL VERDICT: COMPLIANT.', 100.00),
(5, 5, 'NON_COMPLIANT', 'category === "Fintech" && kycImplemented === false', 'Detected potential violation.', 'Verified violation.', 'FINAL VERDICT: NON_COMPLIANT.', 0.00),
(6, 9, 'COMPLIANT', 'category === "Food" && (efsaCompliance === false || allergensLabeled === false || additivesApproved === false)', 'No violation detected.', 'Validation confirmed compliance.', 'FINAL VERDICT: COMPLIANT.', 100.00),
(6, 10, 'COMPLIANT', 'containsAlcohol === true && (alcoholPercentageMentioned === false || ageRestrictionsApplied === false)', 'No violation detected.', 'Validation confirmed compliance.', 'FINAL VERDICT: COMPLIANT.', 100.00),
(7, 2, 'NON_COMPLIANT', 'usesAiDecisionMaking === true && humanReviewAI === false', 'Detected potential violation.', 'Verified violation.', 'FINAL VERDICT: NON_COMPLIANT.', 0.00),
(7, 1, 'COMPLIANT', 'collectsPersonalData === true && hasUserConsent === false', 'No violation detected.', 'Validation confirmed compliance.', 'FINAL VERDICT: COMPLIANT.', 100.00),
(8, 8, 'COMPLIANT', 'handlesCardPaymentInfo === true && (pciDssCompliance === false || transactionsEncrypted === false)', 'No violation detected.', 'Validation confirmed compliance.', 'FINAL VERDICT: COMPLIANT.', 100.00),
(9, 4, 'NON_COMPLIANT', 'sharedWithThirdParties === true && optOutDataSelling === false', 'Detected potential violation.', 'Verified violation.', 'FINAL VERDICT: NON_COMPLIANT.', 0.00),
(10, 13, 'NON_COMPLIANT', 'category === "Healthcare" && (cdscoCompliance === false || medicalProductApproved === false)', 'Detected potential violation.', 'Verified violation.', 'FINAL VERDICT: NON_COMPLIANT.', 0.00),
(11, 6, 'COMPLIANT', 'category === "Food" && fssaiCertification === false', 'No violation detected.', 'Validation confirmed compliance.', 'FINAL VERDICT: COMPLIANT.', 100.00),
(13, 12, 'COMPLIANT', 'category === "Healthcare" && isMedicalDevice === true && (mdrCompliance === false || safetyClinicalValidation === false)', 'No violation detected.', 'Validation confirmed compliance.', 'FINAL VERDICT: COMPLIANT.', 100.00),
(14, 10, 'NON_COMPLIANT', 'containsAlcohol === true && (alcoholPercentageMentioned === false || ageRestrictionsApplied === false)', 'Detected potential violation.', 'Verified violation.', 'FINAL VERDICT: NON_COMPLIANT.', 0.00),
(14, 9, 'COMPLIANT', 'category === "Food" && (efsaCompliance === false || allergensLabeled === false || additivesApproved === false)', 'No violation detected.', 'Validation confirmed compliance.', 'FINAL VERDICT: COMPLIANT.', 100.00),
(15, 11, 'COMPLIANT', 'category === "Fintech" && (psd2Compliance === false || strongCustomerAuthentication === false)', 'No violation detected.', 'Validation confirmed compliance.', 'FINAL VERDICT: COMPLIANT.', 100.00),
(16, 3, 'NON_COMPLIANT', 'collectsPersonalData === true && consentBeforeStoring === false', 'Detected potential violation.', 'Verified violation.', 'FINAL VERDICT: NON_COMPLIANT.', 0.00),
(17, 13, 'COMPLIANT', 'category === "Healthcare" && (cdscoCompliance === false || medicalProductApproved === false)', 'No violation detected.', 'Validation confirmed compliance.', 'FINAL VERDICT: COMPLIANT.', 100.00),
(18, 7, 'COMPLIANT', 'category === "Food" && fdaRegistration === false', 'No violation detected.', 'Validation confirmed compliance.', 'FINAL VERDICT: COMPLIANT.', 100.00);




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
