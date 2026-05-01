/**
 * Preprocess OIwiki markdown content before rendering.
 * 1. Cleans frontmatter and --8<-- directives (shared logic)
 * 2. Converts [^label] inline footnote references to superscript links
 */
import { cleanOIwikiContent } from 'shared/oiwikiCleaner';

// Convert [^label] footnote references to superscript links
function processFootnotes(md: string): string {
  const defs = new Map<string, string>();
  const defRe = /^\[\^([^\]]+)\]:\s*(.+)$/gm;
  let defMatch: RegExpExecArray | null;
  while ((defMatch = defRe.exec(md)) !== null) {
    defs.set(defMatch[1], defMatch[2].trim());
  }

  let result = md.replace(defRe, '');
  result = result.replace(/\[\^([^\]]+)\](?!:)/g, (_, label) => {
    const def = defs.get(label);
    if (def) {
      return `<sup><a title="${def.replace(/"/g, '&quot;')}">[${label}]</a></sup>`;
    }
    return `<sup>[${label}]</sup>`;
  });

  if (defs.size > 0) {
    result += '\n\n---\n\n';
    for (const [label, def] of defs) {
      result += `[^${label}]: ${def}\n\n`;
    }
  }
  return result;
}

export function preprocessOIwiki(md: string): string {
  return processFootnotes(cleanOIwikiContent(md));
}
