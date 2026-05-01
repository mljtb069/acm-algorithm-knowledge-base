import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import rehypeKatex from 'rehype-katex';
import rehypeStringify from 'rehype-stringify';
import { findAdmonitionBlocks, type AdmonitionBlock } from 'shared/admonition';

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

const ADMON_STYLE = 'border-left:4px solid __BORDER__;border-radius:4px;padding:12px 16px;margin:16px 0;';
const TITLE_STYLE = 'font-weight:600;color:__TEXT__;margin-bottom:8px;font-size:13px;cursor:default;';

function renderInlineMd(md: string): string {
  const result = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeKatex, { strict: false })
    .use(rehypeStringify)
    .processSync(md);
  return String(result);
}

function buildAdmonitionBlock(block: AdmonitionBlock, innerHtml: string): string {
  const c = ADMONITION_COLORS[block.type] || ADMONITION_COLORS.note;
  const displayTitle = block.title || block.type.charAt(0).toUpperCase() + block.type.slice(1);
  const style = ADMON_STYLE.replace('__BORDER__', c.border);
  const titleStyle = TITLE_STYLE.replace('__TEXT__', c.text);

  if (block.expanded) {
    // ???+  → always-visible
    return `<div style="${style}background:${c.bg};">
<div style="${titleStyle}">${c.icon} ${displayTitle}</div>
${innerHtml}</div>`;
  } else {
    // ???   → foldable (collapsed on web, browsers auto-expand for print)
    return `<details style="${style}background:${c.bg};">
<summary style="${titleStyle}cursor:pointer;list-style:inherit;user-select:none;">${c.icon} ${displayTitle}</summary>
<div style="margin-top:8px;">${innerHtml}</div>
</details>`;
  }
}

function processBlocks(md: string, blocks: AdmonitionBlock[]): string {
  const parts: string[] = [];
  let lastEnd = 0;

  for (const block of blocks) {
    parts.push(md.slice(lastEnd, block.startIndex));
    const innerHtml = renderInlineMd(block.content);
    // Replace newlines with &#10; to prevent remark-parse from breaking HTML blocks at empty lines
    parts.push(buildAdmonitionBlock(block, innerHtml).replace(/\n/g, '&#10;'));
    lastEnd = block.endIndex;
  }
  parts.push(md.slice(lastEnd));
  return parts.join('');
}

// Pre-process markdown to convert ??? admonition blocks to HTML
// The returned string can be passed to ReactMarkdown (with rehype-raw)
export function preprocessContent(md: string): string {
  const blocks = findAdmonitionBlocks(md);
  if (blocks.length === 0) return md;
  return processBlocks(md, blocks);
}
