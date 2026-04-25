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
(1, 'GDPR', 'Europe', NULL, 'Article 6', 'Data Privacy', 'User consent required before collecting personal data.', '{"condition": "collectsPersonalData == true && hasUserConsent == false"}', 'CRITICAL', 'Implement a mandatory consent checkbox on the product interface and store consent logs.', '"Processing shall be lawful only if the data subject has given consent."'),
(2, 'EU AI Act', 'Europe', 'SaaS', 'Title III', 'AI Systems', 'High-risk AI systems must have human oversight (Human Review).', '{"condition": "usesAiDecisionMaking == true && humanReviewAI == false"}', 'CRITICAL', 'Implement a human-in-the-loop oversight mechanism for automated AI decisions.', '"High-risk AI systems shall be designed and developed in such a way to ensure that their operation is sufficiently transparent."'),
(3, 'DPDP Act', 'India', NULL, 'Section 5', 'Data Protection', 'Notice and consent needed for digital personal data processing.', '{"condition": "collectsPersonalData == true && consentBeforeStoring == false"}', 'CRITICAL', 'Update privacy policy to DPDP standards and add a verifiable consent mechanism.', '"A Data Fiduciary may process personal data of a Data Principal only in accordance with the provisions of this Act."'),
(4, 'CCPA', 'USA', NULL, 'Section 1798.120', 'Consumer Privacy', 'Must allow users to opt-out of data selling.', '{"condition": "sharedWithThirdParties == true && optOutDataSelling == false"}', 'HIGH', 'Implement a "Do Not Sell My Personal Information" link and respect global opt-out signals.', '"A consumer shall have the right, at any time, to direct a business that sells personal information about the consumer to third parties not to sell the consumer’s personal information."'),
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

-- COMPLIANT: SaaS in India with DPDP compliant consent
INSERT INTO Product (product_id, product_name, description, category, price, region_id, contains_alcohol, contains_tobacco, extended_compliance_data) VALUES
(1, 'HireSense AI', 'AI recruitment software.', 'SaaS', 299.00, 1, FALSE, FALSE, '{"collectsPersonalData": true, "consentBeforeStoring": true, "purposeDefined": true}');

-- NON_COMPLIANT: Food in India without FSSAI
INSERT INTO Product (product_id, product_name, description, category, price, region_id, contains_alcohol, contains_tobacco, extended_compliance_data) VALUES
(2, 'Quick Brew Coffee', 'Instant coffee mix.', 'Food', 12.50, 1, FALSE, FALSE, '{"fssaiCertification": false, "allergenDetails": true}');

-- COMPLIANT: Healthcare in USA
INSERT INTO Product (product_id, product_name, description, category, price, region_id, contains_alcohol, contains_tobacco, extended_compliance_data) VALUES
(3, 'CareMonitor Pro', 'Remote patient monitoring.', 'Healthcare', 89.00, 2, FALSE, FALSE, '{"collectsPatientData": true, "hasPrivacyPolicy": true}');

-- NON_COMPLIANT: Fintech in USA without PCI-DSS
INSERT INTO Product (product_id, product_name, description, category, price, region_id, contains_alcohol, contains_tobacco, extended_compliance_data) VALUES
(4, 'SwiftPay', 'Mobile payment gateway.', 'Fintech', 1500.00, 2, FALSE, FALSE, '{"handlesCardPaymentInfo": true, "pciDssCompliance": false, "transactionsEncrypted": true}');

-- NON_COMPLIANT: SaaS in EU without Human Review (AI Act)
INSERT INTO Product (product_id, product_name, description, category, price, region_id, contains_alcohol, contains_tobacco, extended_compliance_data) VALUES
(5, 'AutoLawyer AI', 'Automated legal document generator.', 'SaaS', 49.99, 3, FALSE, FALSE, '{"usesAiDecisionMaking": true, "humanReviewAI": false, "hasUserConsent": true}');

-- COMPLIANT: SaaS in EU with full GDPR
INSERT INTO Product (product_id, product_name, description, category, price, region_id, contains_alcohol, contains_tobacco, extended_compliance_data) VALUES
(6, 'SecureFlow SaaS', 'Enterprise workflow management.', 'SaaS', 199.00, 3, FALSE, FALSE, '{"collectsPersonalData": true, "hasUserConsent": true, "hasPrivacyPolicy": true, "requestDataDeletion": true}');
