import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import { visit } from 'unist-util-visit';
import { toString } from 'mdast-util-to-string';
import { computeNumbering, anchorFromHeading, type NumberedHeading } from './numbering.js';

export interface ExtractedHeading {
  level: number;
  text: string;
  anchor: string;
  number_path: string;
}

export function extractHeadings(markdown: string): ExtractedHeading[] {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(markdown);

  const flat: { level: number; text: string; anchor: string }[] = [];

  visit(tree, 'heading', (node: any) => {
    const text = toString(node).trim();
    if (text) {
      flat.push({
        level: node.depth,
        text,
        anchor: anchorFromHeading(text),
      });
    }
  });

  return computeNumbering(flat);
}

export function extractCodeBlocks(markdown: string): { language: string; lineCount: number; startLine: number }[] {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(markdown);
  const blocks: { language: string; lineCount: number; startLine: number }[] = [];

  visit(tree, 'code', (node: any) => {
    const lines = (node.value || '').split('\n').length;
    blocks.push({
      language: node.lang || 'text',
      lineCount: lines,
      startLine: node.position?.start?.line || 1,
    });
  });

  return blocks;
}

export function countWords(markdown: string): number {
  return [...markdown.matchAll(/[\w一-鿿]+/g)].length;
}

export function countChars(markdown: string): number {
  return markdown.replace(/\s/g, '').length;
}
