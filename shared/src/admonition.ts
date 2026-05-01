// Pre-process ??? admonition/callout blocks into raw HTML
// Syntax:
//   ???+ type "Optional Title"
//       Indented content (4 spaces)
//   ??? type
//       Indented content
//
// With + means expanded by default, without + means collapsed

export interface AdmonitionBlock {
  expanded: boolean;
  type: string;
  title: string | null;
  content: string; // dedented markdown content
  startIndex: number;
  endIndex: number;
}

const ADMONITION_START_RE = /^([ \t]*)(\?\?\?)(\+)?\s+([\w-]+)(?:\s+"([^"]*)")?\s*$/;

export function findAdmonitionBlocks(md: string): AdmonitionBlock[] {
  const blocks: AdmonitionBlock[] = [];
  // Use a regex to find all start positions to ensure we get exact indices in the original string
  const regex = new RegExp(ADMONITION_START_RE.source, 'gm');
  let match: RegExpExecArray | null;

  while ((match = regex.exec(md)) !== null) {
    const startIndex = match.index;
    const baseIndent = match[1];
    const expanded = match[3] === '+';
    const type = match[4].toLowerCase();
    const title = match[5] || null;

    // Find the end of the line
    let currentPos = startIndex + match[0].length;
    if (md[currentPos] === '\n') currentPos++;

    let inCodeBlock = false;
    let codeBlockFence = '';
    const contentLines: string[] = [];

    let lineStart = currentPos;
    let endIndex = currentPos;

    while (lineStart < md.length) {
      let lineEnd = md.indexOf('\n', lineStart);
      if (lineEnd === -1) lineEnd = md.length;
      
      const line = md.slice(lineStart, lineEnd);
      const isLastLine = lineEnd === md.length;

      const isEmpty = /^[ \t]*$/.test(line);

      if (!inCodeBlock) {
        const fenceMatch = line.match(/^([ \t]*)(```+|~~~+)/);
        if (fenceMatch && fenceMatch[1].length >= baseIndent.length + 4) {
          inCodeBlock = true;
          codeBlockFence = fenceMatch[2];
        }
      } else {
        const fenceMatch = line.match(/^[ \t]*(```+|~~~+)/);
        if (fenceMatch && fenceMatch[1].includes(codeBlockFence)) {
          inCodeBlock = false;
        }
      }

      if (!inCodeBlock) {
        if (!isEmpty && !line.startsWith(baseIndent + '    ') && !line.startsWith(baseIndent + '\t')) {
          break;
        }
      }

      contentLines.push(line);
      lineStart = lineEnd + 1;
      endIndex = lineStart;
    }

    // Now dedent contentLines
    const dedentStr = baseIndent + '    ';
    const dedentTab = baseIndent + '\t';
    const dedented = contentLines.map(line => {
      if (line.startsWith(dedentStr)) return line.slice(dedentStr.length);
      if (line.startsWith(dedentTab)) return line.slice(dedentTab.length);
      if (line.startsWith(baseIndent)) return line.slice(baseIndent.length);
      return line.trimStart();
    });

    // Remove trailing empty lines from content
    while (dedented.length > 0 && /^[ \t]*$/.test(dedented[dedented.length - 1])) {
      dedented.pop();
      contentLines.pop();
    }

    // Recompute endIndex after trimming trailing empty lines
    let finalEndIndex = currentPos;
    for (const l of contentLines) {
      finalEndIndex += l.length + 1;
    }
    // if the original didn't have a newline at the very end, we might overshoot by 1
    if (finalEndIndex > md.length) finalEndIndex = md.length;

    const content = dedented.join('\n');

    blocks.push({
      expanded,
      type,
      title,
      content,
      startIndex,
      endIndex: finalEndIndex,
    });

    // Set regex lastIndex to continue after this block
    regex.lastIndex = finalEndIndex;
  }
  return blocks;
}

const ADMONITION_COLORS: Record<string, { bg: string; border: string; text: string; icon: string }> = {
  note: { bg: '#e8f4fd', border: '#2196f3', text: '#1565c0', icon: '📝' },
  tip: { bg: '#e8f5e9', border: '#4caf50', text: '#2e7d32', icon: '💡' },
  warning: { bg: '#fff3e0', border: '#ff9800', text: '#e65100', icon: '⚠️' },
  danger: { bg: '#fce4ec', border: '#f44336', text: '#c62828', icon: '🚫' },
  info: { bg: '#e3f2fd', border: '#2196f3', text: '#0d47a1', icon: 'ℹ️' },
  success: { bg: '#e8f5e9', border: '#4caf50', text: '#1b5e20', icon: '✅' },
  question: { bg: '#f3e5f5', border: '#9c27b0', text: '#6a1b9a', icon: '❓' },
  bug: { bg: '#fce4ec', border: '#f44336', text: '#b71c1c', icon: '🐛' },
  example: { bg: '#e8eaf6', border: '#3f51b5', text: '#1a237e', icon: '📋' },
  quote: { bg: '#f5f5f5', border: '#9e9e9e', text: '#424242', icon: '💬' },
};

const ADMONITION_STYLE =
  `border-left:4px solid __BORDER__;border-radius:4px;padding:12px 16px;margin:16px 0;page-break-inside:avoid;`;

const ADMONITION_TITLE_STYLE =
  `font-weight:600;color:__TEXT__;margin-bottom:8px;font-size:12pt;cursor:default;`;

function admonitionWrapper(type: string, title: string | null, expanded: boolean, innerHtml: string): string {
  const c = ADMONITION_COLORS[type] || ADMONITION_COLORS.note;
  const displayTitle = title || type.charAt(0).toUpperCase() + type.slice(1);
  const titleHtml = `<div style="${ADMONITION_TITLE_STYLE.replace('__TEXT__', c.text)}">${c.icon} ${displayTitle}</div>`;

  if (expanded) {
    // ???+  → always-visible block
    return `<div style="${ADMONITION_STYLE.replace('__BORDER__', c.border)}background:${c.bg};">${titleHtml}${innerHtml}</div>`;
  } else {
    // ???   → foldable <details> block (collapsed on web, browsers auto-expand when printing)
    return `<details style="${ADMONITION_STYLE.replace('__BORDER__', c.border)}background:${c.bg};">
<summary style="${ADMONITION_TITLE_STYLE.replace('__TEXT__', c.text)}cursor:pointer;list-style:inherit;user-select:none;">${c.icon} ${displayTitle}</summary>
<div style="margin-top:8px;">${innerHtml}</div>
</details>`;
  }
}

// Process admonitions in markdown, returning HTML string with admonitions converted
export function processAdmonitions(md: string, renderMarkdown: (md: string) => string): string {
  const blocks = findAdmonitionBlocks(md);
  if (blocks.length === 0) return md;

  const parts: string[] = [];
  let lastEnd = 0;

  for (const block of blocks) {
    parts.push(md.slice(lastEnd, block.startIndex));
    const innerHtml = renderMarkdown(block.content);
    parts.push(admonitionWrapper(block.type, block.title, block.expanded, innerHtml));
    lastEnd = block.endIndex;
  }
  parts.push(md.slice(lastEnd));

  return parts.join('');
}