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
-- Note: Assuming DOCUMENT_TYPE has 'Privacy_Policy', 'ISO_27001_Certificate', 'SOC2_Report', etc.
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

-- ISO Certificate (Assuming ISO_27001_Certificate exists)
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

-- Government License (Assuming Government_License or similar)
INSERT INTO RKMS_DOCUMENT_AUTHENTICITY_SIGNAL (type_id, marker_id, trust_bonus, detection_method, detection_pattern) 
SELECT type_id, (SELECT marker_id FROM RKMS_AUTHENTICITY_MARKER WHERE marker_name = 'Authority'), 25, 'REGEX', '(?i)(government|department\\s*of|ministry)' 
FROM DOCUMENT_TYPE WHERE name = 'Government_License' OR name = 'Banking_License';

INSERT INTO RKMS_DOCUMENT_AUTHENTICITY_SIGNAL (type_id, marker_id, trust_bonus, detection_method, detection_pattern) 
SELECT type_id, (SELECT marker_id FROM RKMS_AUTHENTICITY_MARKER WHERE marker_name = 'License Number'), 20, 'REGEX', '(?i)(license\\s*no|lic\\s*no)' 
FROM DOCUMENT_TYPE WHERE name = 'Government_License' OR name = 'Banking_License';

INSERT INTO RKMS_DOCUMENT_AUTHENTICITY_SIGNAL (type_id, marker_id, trust_bonus, detection_method, detection_pattern) 
SELECT type_id, (SELECT marker_id FROM RKMS_AUTHENTICITY_MARKER WHERE marker_name = 'Seal'), 10, 'KEYWORD', 'seal' 
FROM DOCUMENT_TYPE WHERE name = 'Government_License' OR name = 'Banking_License';

INSERT INTO RKMS_DOCUMENT_AUTHENTICITY_SIGNAL (type_id, marker_id, trust_bonus, detection_method, detection_pattern) 
SELECT type_id, (SELECT marker_id FROM RKMS_AUTHENTICITY_MARKER WHERE marker_name = 'QR Code'), 10, 'KEYWORD', 'qr code' 
FROM DOCUMENT_TYPE WHERE name = 'Government_License' OR name = 'Banking_License';
