/**
 * Clean OIwiki-specific syntax from raw markdown before storing.
 * Shared between server (import-time) and client (render-time fallback).
 */

// Strip OIwiki metadata lines at the very start of the document.
// These are single-line key-value pairs like "author: name1, name2".
function stripFrontmatter(md: string): string {
  return md.replace(/^(author|date|tags|translator|reviewer|disqus):[^\n]*\n+/i, '');
}

function removeInvisibles(md: string): string {
  // Remove BOM and zero-width characters that might break parsers
  let result = md.replace(/^\uFEFF/, '');
  result = result.replace(/[\u200B-\u200D\uFEFF]/g, '');
  // Normalize newlines to LF
  result = result.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return result;
}

// Replace OIwiki snippet include directives with readable code comments.
// --8<-- "path/to/file.cpp" → // [snippet: path/to/file.cpp]
function replaceSnippets(md: string): string {
  return md.replace(/--8<--\s+"([^"]+)"/g, '// [snippet: $1]');
}

export function cleanOIwikiContent(md: string): string {
  let result = removeInvisibles(md);
  result = stripFrontmatter(result);
  result = replaceSnippets(result);
  return result;
}
