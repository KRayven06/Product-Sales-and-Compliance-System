-- Seed Data: Legal Knowledge Base
-- Migrated from the original hardcoded MOCK_KNOWLEDGE_BASE array

INSERT OR IGNORE INTO laws (id, name, article, description, requirement, region) VALUES
('gdpr-art-6',    'General Data Protection Regulation (GDPR)', 'Article 6(1)(a)',   'Requires explicit and lawful consent before processing personal data.',                                          'Organizations must collect explicit user consent prior to saving any personally identifiable information (PII).',                                                                    'EU'),
('gdpr-art-28',   'General Data Protection Regulation (GDPR)', 'Article 28',        'Data processing by third-party processors requires strong legal guarantees.',                                    'When sending data to a third-party API (e.g., OpenAI), a Data Processing Agreement and clear user consent/notice must exist.',                                                        'EU'),
('ai-act-art-5',  'European AI Act',                           'Article 5',         'Prohibits certain AI practices like manipulative subliminal techniques or unacceptable biometric categorization.', 'High-risk AI systems must have robust testing, clear human oversight, and explainability.',                                                                                           'EU'),
('dpdp-sec-5',    'Digital Personal Data Protection Act (India)', 'Section 5',      'Notice and Consent flow for all personal data collection.',                                                      'Notice must be provided in multiple languages describing the data being collected and its purpose. Unbundled consent is required.',                                                   'IN'),
('ccpa-1798-120', 'California Consumer Privacy Act (CCPA)',    'Section 1798.120',  'Right to opt-out of the sale or sharing of personal information.',                                               'Websites tracking user behavior or sharing data must provide a clear "Do Not Sell My Personal Information" link.',                                                                   'US'),
('hipaa-164-312', 'Health Insurance Portability and Accountability Act (HIPAA)', 'Section 164.312', 'Technical safeguards for protected health information (PHI).',                                  'Automated decisions and third-party APIs used on health data require audit controls, encryption, and Business Associate Agreements.',                                                 'US');

-- Seed violation triggers for each law
INSERT OR IGNORE INTO law_triggers (law_id, trigger_key) VALUES
('gdpr-art-6',    'collectsPersonalData'),
('gdpr-art-6',    'tracksUserBehavior'),
('gdpr-art-28',   'usesThirdPartyAPIs'),
('gdpr-art-28',   'collectsPersonalData'),
('ai-act-art-5',  'performsAutomatedDecisions'),
('ai-act-art-5',  'storesBiometricData'),
('dpdp-sec-5',    'collectsPersonalData'),
('ccpa-1798-120', 'tracksUserBehavior'),
('hipaa-164-312', 'collectsPersonalData'),
('hipaa-164-312', 'usesThirdPartyAPIs');
