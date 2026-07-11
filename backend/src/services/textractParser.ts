export function parseTextractResponse(json: any): Record<string, string> {
  const parsedFields: Record<string, string> = {};

  if (!json?.Blocks || !Array.isArray(json.Blocks)) {
    console.warn('[TEXTRACT_PARSER] Invalid Textract response structure: Missing Blocks array');
    return parsedFields;
  }

  const blocks = json.Blocks;

  console.log('[TEXTRACT_PARSER] --- RAW BLOCKS DUMP ---');
  for (const block of blocks) {
    console.log(JSON.stringify({
      Id: block.Id,
      BlockType: block.BlockType,
      EntityTypes: block.EntityTypes,
      Text: block.Text,
      Confidence: block.Confidence,
      Relationships: block.Relationships ? block.Relationships.map((r: any) => ({ Type: r.Type, Ids: r.Ids })) : undefined
    }));
  }
  console.log('[TEXTRACT_PARSER] --- END RAW BLOCKS DUMP ---');

  // 1. Map blocks by ID for easy lookup
  const blockMap: Record<string, any> = {};
  for (const block of blocks) {
    if (block.Id) {
      blockMap[block.Id] = block;
    }
  }

  // Helper to extract text from a block's children (WORD blocks)
  const extractText = (block: any): { text: string; confidence: number } => {
    let text = '';
    let confidenceSum = 0;
    let wordCount = 0;

    if (block.Relationships) {
      for (const rel of block.Relationships) {
        if (rel.Type === 'CHILD') {
          for (const childId of rel.Ids) {
            const childBlock = blockMap[childId];
            if (childBlock && childBlock.BlockType === 'WORD') {
              text += childBlock.Text + ' ';
              confidenceSum += childBlock.Confidence || 0;
              wordCount++;
            }
          }
        }
      }
    }

    return {
      text: text.trim(),
      confidence: wordCount > 0 ? confidenceSum / wordCount : 0
    };
  };

  // Helper to normalize keys to a canonical format
  const normalizeKey = (rawKey: string): string => {
    const lowerKey = rawKey.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();

    if (/licen[sc]e (no|number)|manufacturing licen[sc]e/i.test(lowerKey)) return 'license_number';
    if (/batch (no|number)|lot (no|number)/i.test(lowerKey)) return 'batch_number';
    if (/expiry (date)|exp( date)?/i.test(lowerKey)) return 'expiry_date';
    if (/manufacturing (date)|mfg( date)?/i.test(lowerKey)) return 'manufacturing_date';
    if (/serial (no|number)/i.test(lowerKey)) return 'serial_number';
    if (/product (name)|item/i.test(lowerKey)) return 'product_name';
    if (/manufacturer|company/i.test(lowerKey)) return 'manufacturer';
    if (/fssai|fssai (no|number|license)/i.test(lowerKey)) return 'fssaiLicenseNumber';
    
    // Fallback: just replace spaces with underscores
    return lowerKey.replace(/\s+/g, '_');
  };

  // 2. Find KEY_VALUE_SET KEY blocks and extract their VALUEs
  for (const block of blocks) {
    if (block.BlockType === 'KEY_VALUE_SET' && block.EntityTypes?.includes('KEY')) {
      const keyResult = extractText(block);
      
      // Find the associated VALUE block
      if (block.Relationships) {
        for (const rel of block.Relationships) {
          if (rel.Type === 'VALUE') {
            for (const valueId of rel.Ids) {
              const valueBlock = blockMap[valueId];
              if (valueBlock) {
                const valueResult = extractText(valueBlock);
                
                // Confidence filtering: Ignore low confidence values
                if (valueResult.confidence >= 80) {
                  const normalizedKey = normalizeKey(keyResult.text);
                  // Don't overwrite existing higher confidence or already parsed fields with empty ones
                  if (normalizedKey && valueResult.text) {
                    parsedFields[normalizedKey] = valueResult.text;
                  }
                } else {
                  console.log(`[TEXTRACT] Ignored key '${keyResult.text}' due to low confidence (${valueResult.confidence.toFixed(1)}%)`);
                }
              }
            }
          }
        }
      }
    }
  }

  // 3. Fallback Parser (Regex on LINE blocks) if no KEY_VALUE_SET fields were successfully parsed
  let hasKeyValueSets = false;
  for (const block of blocks) {
    if (block.BlockType === 'KEY_VALUE_SET') {
      hasKeyValueSets = true;
      break;
    }
  }

  if (!hasKeyValueSets || Object.keys(parsedFields).length === 0) {
    console.log('[TEXTRACT_PARSER] No KEY_VALUE_SET blocks found or extracted. Running fallback LINE regex parser.');
    const lines = blocks.filter((b: any) => b.BlockType === 'LINE').map((b: any) => b.Text || '');
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // License Number
      const licenseMatch = line.match(/licen[sc]e\s*(no|number|#)?\s*[:\-]?\s*([a-z0-9\-]+)/i);
      if (licenseMatch && licenseMatch[2] && !parsedFields['license_number']) parsedFields['license_number'] = licenseMatch[2].trim();
      
      // Batch Number
      const batchMatch = line.match(/(batch|lot)\s*(no|number|#)?\s*[:\-]?\s*([a-z0-9\-]+)/i);
      if (batchMatch && batchMatch[3] && !parsedFields['batch_number']) parsedFields['batch_number'] = batchMatch[3].trim();
      
      // FSSAI
      const fssaiMatch = line.match(/fssai\s*(licen[sc]e|no|number|#)?\s*[:\-]?\s*([0-9]{14})/i);
      if (fssaiMatch && fssaiMatch[2] && !parsedFields['fssaiLicenseNumber']) parsedFields['fssaiLicenseNumber'] = fssaiMatch[2].trim();

      // Manufacturer
      const mfgMatch = line.match(/(manufacturer|manufactured by|company)\s*[:\-]?\s*(.+)/i);
      if (mfgMatch && mfgMatch[2] && !parsedFields['manufacturer']) parsedFields['manufacturer'] = mfgMatch[2].trim();

      // Expiry Date
      const expMatch = line.match(/(expiry|exp)\s*(date)?\s*[:\-]?\s*([0-9\/\-]+)/i);
      if (expMatch && expMatch[3] && !parsedFields['expiry_date']) parsedFields['expiry_date'] = expMatch[3].trim();
      
      // Manufacturing Date
      const mfgDateMatch = line.match(/(mfg|manufacturing)\s*(date)?\s*[:\-]?\s*([0-9\/\-]+)/i);
      if (mfgDateMatch && mfgDateMatch[3] && !parsedFields['manufacturing_date']) parsedFields['manufacturing_date'] = mfgDateMatch[3].trim();
      
      // Serial Number
      const serialMatch = line.match(/(serial|sn)\s*(no|number|#)?\s*[:\-]?\s*([a-z0-9\-]+)/i);
      if (serialMatch && serialMatch[3] && !parsedFields['serial_number']) parsedFields['serial_number'] = serialMatch[3].trim();
    }
  }

  return parsedFields;
}
