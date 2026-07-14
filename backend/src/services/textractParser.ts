export interface ExtractedField {
  value: string;
  confidence: number;
}

export interface ParseResult {
  parsedFields: Record<string, ExtractedField>;
  extractedText: string;
  averageConfidence: number;
}

export function parseTextractResponse(json: any): ParseResult {
  const parsedFields: Record<string, ExtractedField> = {};
  let extractedText = '';
  let totalConfidence = 0;
  let textBlockCount = 0;

  if (!json?.Blocks || !Array.isArray(json.Blocks)) {
    console.warn('[TEXTRACT_PARSER] Invalid Textract response structure: Missing Blocks array');
    return { parsedFields, extractedText, averageConfidence: 0 };
  }

  const blocks = json.Blocks;

  // Extract full text and document confidence
  const lineBlocks = blocks.filter((b: any) => b.BlockType === 'LINE');
  for (const block of lineBlocks) {
    if (block.Text) {
      extractedText += block.Text + '\n';
      totalConfidence += block.Confidence || 0;
      textBlockCount++;
    }
  }
  const averageConfidence = textBlockCount > 0 ? totalConfidence / textBlockCount : 0;
  extractedText = extractedText.trim();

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

  return { parsedFields, extractedText, averageConfidence };
}
