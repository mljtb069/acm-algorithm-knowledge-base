import { describe, it, expect } from 'vitest';
import { cleanOIwikiContent } from 'shared/oiwikiCleaner';

describe('oiwikiCleaner', () => {
  it('should remove BOM and zero-width spaces', () => {
    const md = '\uFEFF# Title\nSome text\u200B with invisible \u200Dcharacters.';
    const result = cleanOIwikiContent(md);
    expect(result).toBe('# Title\nSome text with invisible characters.');
  });

  it('should normalize CRLF to LF', () => {
    const md = 'Line 1\r\nLine 2\rLine 3';
    const result = cleanOIwikiContent(md);
    expect(result).toBe('Line 1\nLine 2\nLine 3');
  });
});
