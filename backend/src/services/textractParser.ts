export interface ExtractedField {
  value: string;
  confidence: number;
}

export function parseTextractResponse(json: any): Record<string, ExtractedField> {
  const parsedFields: Record<string, ExtractedField> = {};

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

  // Helper to normalize keys slightly to remove punctuation but keep raw text
  const cleanKey = (rawKey: string): string => {
    return rawKey.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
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
                  const normalizedKey = cleanKey(keyResult.text);
                  if (normalizedKey && valueResult.text) {
                    parsedFields[normalizedKey] = {
                      value: valueResult.text,
                      confidence: valueResult.confidence
                    };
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
      
      // For LINE blocks, we can try to extract key-value pairs if they have a colon
      if (line.includes(':')) {
        const parts = line.split(':');
        if (parts.length >= 2) {
          const key = cleanKey(parts[0]);
          const value = parts.slice(1).join(':').trim();
          if (key && value && !parsedFields[key]) {
            parsedFields[key] = {
              value: value,
              confidence: 100
            };
          }
        }
      }
    }
  }

  return parsedFields;
}
