import { config } from '../config.js';
import { extractHeadings, extractCodeBlocks, countWords, countChars } from '../utils/headingExtractor.js';
import type { AnalysisResult, OutlineItem } from '../../../shared/src/types';

export function analyze(content: string): AnalysisResult {
  const headings = extractHeadings(content);
  const codeBlocks = extractCodeBlocks(content);
  const wordCount = countWords(content);
  const charCount = countChars(content);

  // Get title from first H1
  const title = headings.find(h => h.level === 1)?.text || null;

  // Convert flat headings to tree structure for outline
  const outline = buildOutlineTree(headings);

  // Heuristic category detection
  const suggestedCategory = detectCategory(content);

  return {
    title,
    headings: headings.map(h => ({
      level: h.level,
      text: h.text,
      anchor: h.anchor,
      number_path: h.number_path,
    })),
    outline,
    codeBlocks,
    wordCount,
    charCount,
    suggestedCategory,
  };
}

export async function importFromUrl(url: string): Promise<{ markdown: string; title: string; source: string }> {
  // Validate URL format
  try {
    new URL(url);
  } catch {
    throw new Error('无效的 URL 格式');
  }

  if (!/^https?:/i.test(url)) {
    throw new Error('仅支持 HTTP/HTTPS 协议');
  }

  // Fetch HTML from URL with timeout
  const timeoutMs = config.urlImportTimeout;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; ACM-KB/1.0)',
      },
      signal: controller.signal,
    });
  } catch (err: any) {
    clearTimeout(timer);
    if (err.name === 'AbortError') {
      throw new Error('请求超时：目标网站响应时间超过 30 秒');
    }
    throw new Error(`无法连接到目标网站：${err.message}`);
  }
  clearTimeout(timer);

  if (!response.ok) {
    throw new Error(`目标网站返回错误 (${response.status})`);
  }

  // Check content type
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/html') && !contentType.includes('text/plain')) {
    throw new Error('目标 URL 不是有效的 HTML 页面');
  }

  const html = await response.text();

  // Simple HTML to markdown conversion
  // Extract title
  const titleMatch = html.match(/<title>([^<]*)<\/title>/i);
  let title = titleMatch ? titleMatch[1].trim().replace(/\s*[-–|]\s*OI Wiki.*$/i, '').trim() : 'Imported';

  // Extract main content (try article, main, or body)
  let content = '';
  const articleMatch = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i)
    || html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)
    || html.match(/<div[^>]*class="[^"]*content[^"]*"[^>]*>([\s\S]*?)<\/div>/i)
    || html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);

  if (articleMatch) {
    content = articleMatch[1];
  } else {
    content = html;
  }

  // Convert HTML to markdown-like format
  const markdown = htmlToMarkdown(content);

  return {
    markdown,
    title,
    source: url,
  };
}

function htmlToMarkdown(html: string): string {
  let md = html;

  // Remove script and style tags
  md = md.replace(/<script[\s\S]*?<\/script>/gi, '');
  md = md.replace(/<style[\s\S]*?<\/style>/gi, '');
  md = md.replace(/<nav[\s\S]*?<\/nav>/gi, '');
  md = md.replace(/<footer[\s\S]*?<\/footer>/gi, '');

  // Headings
  for (let i = 6; i >= 1; i--) {
    const regex = new RegExp(`<h${i}[^>]*>([\\s\\S]*?)<\\/h${i}>`, 'gi');
    md = md.replace(regex, (_m, text) => `\n${'#'.repeat(i)} ${stripHtml(text).trim()}\n`);
  }

  // Code blocks
  md = md.replace(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/gi, (_m, code) => {
    const langMatch = _m.match(/class="[^"]*language-(\w+)/);
    const lang = langMatch ? langMatch[1] : '';
    return `\n\`\`\`${lang}\n${decodeHtml(stripHtml(code))}\n\`\`\`\n`;
  });

  // Inline code
  md = md.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`');

  // Bold and italic
  md = md.replace(/<strong[^>]*>([\s\S]*?)<\/strong>/gi, '**$1**');
  md = md.replace(/<b[^>]*>([\s\S]*?)<\/b>/gi, '**$1**');
  md = md.replace(/<em[^>]*>([\s\S]*?)<\/em>/gi, '*$1*');
  md = md.replace(/<i[^>]*>([\s\S]*?)<\/i>/gi, '*$1*');

  // Paragraphs
  md = md.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, '\n$1\n');

  // Line breaks
  md = md.replace(/<br\s*\/?>/gi, '\n');

  // Lists
  md = md.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n');
  md = md.replace(/<\/ul>|<\/ol>/gi, '\n');
  md = md.replace(/<[uo]l[^>]*>/gi, '\n');

  // Links
  md = md.replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)');

  // Images
  md = md.replace(/<img[^>]*src="([^"]*)"[^>]*alt="([^"]*)"[^>]*>/gi, '![$2]($1)');
  md = md.replace(/<img[^>]*src="([^"]*)"[^>]*>/gi, '![]($1)');

  // Tables
  md = md.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (_m, content) => {
    const headers: string[] = [];
    const rows: string[] = [];

    const thMatches = content.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/gi);
    for (const th of thMatches) {
      headers.push(stripHtml(th[1]).trim());
    }

    const trMatches = content.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi);
    for (const tr of trMatches) {
      const tdMatches = tr[1].match(/<td[^>]*>([\s\S]*?)<\/td>/gi);
      if (tdMatches) {
        const cells = tdMatches.map((td: string) => stripHtml(td.replace(/<td[^>]*>/, '').replace(/<\/td>/, '')).trim());
        rows.push('| ' + cells.join(' | ') + ' |');
      }
    }

    if (headers.length > 0) {
      return '\n| ' + headers.join(' | ') + ' |\n| ' + headers.map(() => '---').join(' | ') + ' |\n' + rows.join('\n') + '\n';
    }
    return rows.join('\n');
  });

  // OIwiki admonition blocks → ??? syntax
  md = md.replace(/<div[^>]*class="[^"]*admonition\s+(\w+)[^"]*"[^>]*>([\s\S]*?)<\/div>/gi, (_m, type, innerRaw) => {
    // Extract optional title from <p class="admonition-title"> or first <strong>
    let title = '';
    let body = innerRaw;
    const titleMatch = innerRaw.match(/<p[^>]*class="[^"]*admonition-title[^"]*"[^>]*>([\s\S]*?)<\/p>/i)
      || innerRaw.match(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/i);
    if (titleMatch) {
      title = stripHtml(titleMatch[1]).trim();
      body = innerRaw.replace(titleMatch[0], '');
    }
    const cleanBody = stripHtml(body).trim()
      .split('\n').map(l => '    ' + l.trim()).join('\n');
    const titlePart = title ? ` "${title}"` : '';
    return `\n???+ ${type}${titlePart}\n${cleanBody}\n`;
  });

  // Remove remaining HTML tags
  md = md.replace(/<[^>]+>/g, '');

  // Decode HTML entities
  md = decodeHtml(md);

  // Clean up multiple blank lines
  md = md.replace(/\n{3,}/g, '\n\n');

  return md.trim();
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, '');
}

function decodeHtml(html: string): string {
  const named: Record<string, string> = {
    '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'",
    '&#39;': "'", '&#x27;': "'", '&nbsp;': ' ',
    '&copy;': '©', '&reg;': '®', '&trade;': '™',
    '&mdash;': '—', '&ndash;': '–', '&hellip;': '…',
    '&lsquo;': '‘', '&rsquo;': '’', '&ldquo;': '“', '&rdquo;': '”',
    '&laquo;': '«', '&raquo;': '»', '&middot;': '·',
    '&times;': '×', '&divide;': '÷', '&plusmn;': '±',
    '&ne;': '≠', '&le;': '≤', '&ge;': '≥',
    '&infin;': '∞', '&sum;': '∑', '&prod;': '∏', '&int;': '∫',
    '&alpha;': 'α', '&beta;': 'β', '&gamma;': 'γ',
    '&delta;': 'δ', '&epsilon;': 'ε', '&theta;': 'θ',
    '&pi;': 'π', '&sigma;': 'σ', '&omega;': 'ω',
  };

  return html
    .replace(/&[a-zA-Z]+;/g, (m) => named[m] ?? m)
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)));
}

function detectCategory(content: string): string | null {
  const lower = content.toLowerCase();

  const patterns: [string, RegExp[]][] = [
    ['动态规划', [/动态规划/, /dynamic\s*programming/, /\bdp\b/, /背包/, /knapsack/, /状态转移/]],
    ['图论', [/图论/, /graph/, /最短路径/, /dijkstra/, /最小生成树/, /拓扑排序/, /tarjan/]],
    ['数据结构', [/数据结构/, /线段树/, /树状数组/, /并查集/, /堆/, /栈/, /队列/, /链表/, /trie/]],
    ['数学', [/数论/, /数学/, /gcd/, /素数/, /快速幂/, /组合数学/, /概率/]],
    ['字符串', [/字符串/, /kmp/, /ac自动机/, /后缀/, /hash/, /trie/]],
    ['搜索', [/搜索/, /dfs/, /bfs/, /回溯/, /剪枝/]],
    ['贪心', [/贪心/, /greedy/]],
    ['计算几何', [/几何/, /凸包/, /向量/]],
  ];

  for (const [cat, regexes] of patterns) {
    for (const re of regexes) {
      if (re.test(lower)) return cat;
    }
  }

  return null;
}

function buildOutlineTree(headings: { level: number; text: string; anchor: string; number_path: string }[]): OutlineItem[] {
  const roots: OutlineItem[] = [];
  const stack: OutlineItem[] = [];

  for (let i = 0; i < headings.length; i++) {
    const h = headings[i];
    const node: OutlineItem = {
      id: i + 1,
      level: h.level,
      heading_text: h.text,
      anchor_id: h.anchor,
      number_path: h.number_path,
      sort_order: i,
      parent_id: null,
      children: [],
    };

    while (stack.length > 0 && stack[stack.length - 1].level >= h.level) {
      stack.pop();
    }

    if (stack.length === 0) {
      node.parent_id = null;
      roots.push(node);
    } else {
      node.parent_id = stack[stack.length - 1].id;
      stack[stack.length - 1].children.push(node);
    }

    stack.push(node);
  }

  return roots;
}
