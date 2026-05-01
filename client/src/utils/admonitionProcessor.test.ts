import { describe, it, expect } from 'vitest';
import { preprocessContent } from './admonitionProcessor';

describe('admonitionProcessor', () => {
  it('should process basic admonition', () => {
    const md = `??? note "Title"
    content
`;
    const result = preprocessContent(md);
    expect(result).toContain('<details');
    expect(result).toContain('Title');
    expect(result).toContain('content');
    expect(result).not.toContain('\n</details>'); // Should have replaced \n with &#10;
  });

  it('should handle nested lists and code blocks without breaking', () => {
    const md = `???+ warning "Warning"
    1. Item 1
       \`\`\`cpp
       int main() {
           return 0;
       }
       \`\`\`
    2. Item 2
`;
    const result = preprocessContent(md);
    expect(result).toContain('<div style="'); // ???+ means always visible
    expect(result).toContain('Item 1');
    expect(result).toContain('int main()');
    // Ensure it's not truncated
    expect(result).toContain('Item 2');
  });

  it('should handle unindented empty lines inside code blocks', () => {
    const md = `??? example "Example"
    \`\`\`cpp
    int main() {

        return 0;
    }
    \`\`\`
`;
    const result = preprocessContent(md);
    expect(result).toContain('return 0');
    expect(result).toContain('</pre>');
  });

  it('should replace newlines with &#10; to prevent HTML block truncation', () => {
    const md = `??? note
    line 1

    line 2
`;
    const result = preprocessContent(md);
    // Should contain &#10; instead of actual newlines
    expect(result.includes('\n')).toBe(false);
    expect(result).toContain('line 1');
    expect(result).toContain('line 2');
  });
});

