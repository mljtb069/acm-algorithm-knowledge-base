import { Router } from 'express';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { getDb } from '../db/connection.js';
import { extractHeadings } from '../utils/headingExtractor.js';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import rehypeKatex from 'rehype-katex';
import rehypeStringify from 'rehype-stringify';
import { processAdmonitions } from 'shared/admonition';

export const exportRouter = Router();

interface ExportTask {
  status: 'preparing' | 'in_progress' | 'completed' | 'failed';
  progress: number;
  message: string;
  error?: string;
  pdfBuffer?: Buffer;
  filename?: string;
}

const exportTasks = new Map<string, ExportTask>();

function updateTask(taskId: string, update: Partial<ExportTask>) {
  const task = exportTasks.get(taskId);
  if (task) {
    Object.assign(task, update);
  }
}

// Resolve KaTeX CSS path relative to project root
const __dirname = fileURLToPath(new URL('.', import.meta.url));
const KATEX_CSS = readFileSync(resolve(__dirname, '../../../node_modules/katex/dist/katex.min.css'), 'utf-8');

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createMathPipeline() {
  return unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeKatex)
    .use(rehypeStringify);
}

async function markdownToHtml(md: string): Promise<string> {
  const processed = processAdmonitions(md, (innerMd) => {
    const result = createMathPipeline().processSync(innerMd);
    return String(result);
  });

  const result = await createMathPipeline().process(processed);
  return String(result);
}

function sharedStyles(): string {
  // KaTeX CSS inline — ensures math formulas render in Puppeteer PDF
  return `${KATEX_CSS}
  @page { margin: 2cm; size: A4; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans SC", sans-serif;
    font-size: 11pt;
    line-height: 1.7;
    color: #1a1a2e;
    max-width: 100%;
  }
  h1 { font-size: 20pt; border-bottom: 2px solid #3b82f6; padding-bottom: 8px; page-break-before: avoid; }
  h2 { font-size: 16pt; margin-top: 28px; page-break-before: always; page-break-after: avoid; }
  h3 { font-size: 13pt; margin-top: 20px; page-break-after: avoid; }
  h4 { font-size: 12pt; margin-top: 16px; page-break-after: avoid; }
  h1:first-child { page-break-before: avoid; }
  pre {
    background: #f4f5f7;
    border-left: 4px solid #3b82f6;
    padding: 12px 16px;
    font-family: "JetBrains Mono", "Fira Code", "Consolas", monospace;
    font-size: 9pt;
    line-height: 1.5;
    overflow-x: auto;
    page-break-inside: avoid;
    white-space: pre-wrap;
    word-wrap: break-word;
  }
  code {
    font-family: "JetBrains Mono", "Fira Code", "Consolas", monospace;
    background: #f0f1f3;
    padding: 1px 4px;
    border-radius: 3px;
    font-size: 9pt;
  }
  pre code { background: none; padding: 0; border-radius: 0; }
  table { border-collapse: collapse; width: 100%; margin: 16px 0; page-break-inside: avoid; }
  th, td { border: 1px solid #ddd; padding: 8px 12px; text-align: left; }
  th { background: #f8f9fa; font-weight: 600; }
  blockquote {
    border-left: 3px solid #d1d5db;
    margin-left: 0;
    padding-left: 16px;
    color: #6b7280;
  }
  ul, ol { padding-left: 24px; }
  li { margin: 4px 0; }
  img { max-width: 100%; height: auto; }
  .meta { color: #9ca3af; font-size: 10pt; margin-bottom: 24px; }
  .outline { margin-bottom: 32px; padding: 16px; background: #f8f9fa; border-radius: 6px; }
  .outline h3 { margin-top: 0; page-break-before: avoid; }
  .outline ul { list-style: none; padding-left: 0; }
  .outline li { padding: 2px 0; }
  .outline .l2 { padding-left: 20px; }
  .outline .l3 { padding-left: 40px; }
  .outline .l4 { padding-left: 60px; }
  .outline .l5 { padding-left: 80px; }
  @media print {
    .no-print { display: none !important; }
    body { color: #000; }
  }
  .print-btn {
    position: fixed; top: 16px; right: 16px;
    padding: 8px 16px; background: #3b82f6; color: white;
    border: none; border-radius: 6px; cursor: pointer;
    font-size: 14px; z-index: 100;
  }`;
}

async function renderPrintHtml(kp: any): Promise<string> {
  const headings = extractHeadings(kp.content);
  const bodyHtml = await markdownToHtml(kp.content);

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>${esc(kp.title)}</title>
<style>${sharedStyles()}</style>
</head>
<body>
<button class="print-btn no-print" onclick="window.print()">打印</button>
<div class="meta">
  分类: ${esc(kp.category)} | 字数: ${kp.word_count} |
  更新时间: ${kp.updated_at}
</div>

<div class="outline">
  <h3>目录</h3>
  <ul>
    ${headings.map(h => `<li class="l${Math.min(h.level, 5)}"><strong>${esc(h.number_path)}</strong> ${esc(h.text)}</li>`).join('\n    ')}
  </ul>
</div>

<hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;">

${bodyHtml}
</body>
</html>`;
}

// Render HTML for an entire category with TOC placeholder page numbers
// Page numbers are filled in later by Puppeteer before PDF generation
async function renderCategoryHtml(category: string, kps: any[], onProgress?: (p: number) => void): Promise<string> {
  const bodyParts: string[] = [];

  for (let i = 0; i < kps.length; i++) {
    const kp = kps[i];
    const bodyHtml = await markdownToHtml(kp.content);
    bodyParts.push(`
<div class="kp-section" id="kp-${esc(kp.uuid)}">
  <h1 class="kp-title">${esc(kp.title)}</h1>
  <div class="meta">
    字数: ${kp.word_count} | 更新时间: ${kp.updated_at}
  </div>
  ${bodyHtml}
</div>`);
    if (onProgress) {
      // mapping loop progress to 10~50%
      onProgress(10 + Math.round(((i + 1) / kps.length) * 40));
    }
  }

  const tocItems = kps.map((kp, i) =>
    `<tr class="toc-row" data-uuid="${esc(kp.uuid)}">
      <td class="toc-num">${i + 1}</td>
      <td class="toc-title"><a href="#kp-${esc(kp.uuid)}">${esc(kp.title)}</a></td>
      <td class="toc-page" data-uuid="${esc(kp.uuid)}">—</td>
    </tr>`
  ).join('\n');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>${esc(category)} — 分类导出</title>
<style>
${sharedStyles()}

/* ===== Category TOC (book-style) ===== */
.toc-cover {
  page-break-after: always;
  text-align: center;
  padding-top: 120px;
}
.toc-cover h1 {
  font-size: 26pt;
  border-bottom: none;
  margin-bottom: 8px;
}
.toc-cover .toc-cover-sub {
  font-size: 14pt;
  color: #6b7280;
  margin-bottom: 40px;
}
.toc-cover .toc-cover-meta {
  font-size: 10pt;
  color: #9ca3af;
  margin-top: 60px;
}

.toc-page-break { page-break-after: always; }

.toc-heading {
  font-size: 18pt;
  border-bottom: 2px solid #3b82f6;
  padding-bottom: 8px;
  margin-bottom: 24px;
  page-break-before: avoid;
}
.toc-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11pt;
}
.toc-table th, .toc-table td { border: none; padding: 8px 12px; }
.toc-table th { background: none; }
.toc-table .toc-row { border-bottom: 1px solid #e5e7eb; }
.toc-table .toc-num { width: 48px; text-align: right; color: #9ca3af; font-size: 10pt; }
.toc-table .toc-title { position: relative; }
.toc-table .toc-title::after {
  content: "";
  position: absolute;
  bottom: 8px;
  left: 0;
  right: 60px;
  border-bottom: 2px dotted #d1d5db;
}
.toc-table .toc-title a {
  color: #1a1a2e;
  text-decoration: none;
  display: inline;
  background: white;
  padding-right: 6px;
  position: relative;
  z-index: 1;
}
.toc-table .toc-title a:hover { color: #3b82f6; }
.toc-table .toc-page {
  width: 60px;
  text-align: right;
  color: #3b82f6;
  font-weight: 500;
  background: white;
  position: relative;
  z-index: 1;
}

/* ===== Knowledge point sections ===== */
.kp-section {
  page-break-before: always;
}
.kp-section:first-of-type {
  page-break-before: always;
}
.kp-section .kp-title {
  font-size: 20pt;
  border-bottom: 2px solid #3b82f6;
  padding-bottom: 8px;
  page-break-before: avoid;
}

/* ===== Sizing marker to calibrate page height ===== */
.page-measure {
  position: absolute;
  visibility: hidden;
  height: 1px;
  width: 1px;
}
</style>
</head>
<body>

<!-- Cover page -->
<div class="toc-cover">
  <h1>${esc(category)}</h1>
  <p class="toc-cover-sub">分类知识合集</p>
  <p style="font-size:11pt;color:#4b5563;">共收录 <strong>${kps.length}</strong> 篇知识点</p>
  <p class="toc-cover-meta">导出时间: ${new Date().toLocaleString('zh-CN')}</p>
</div>

<!-- TOC page -->
<div class="toc-page-break">
  <h2 class="toc-heading">目 录</h2>
  <table class="toc-table">
    <thead>
      <tr style="border-bottom:2px solid #d1d5db;">
        <th class="toc-num" style="width:48px;text-align:right;">序号</th>
        <th class="toc-title">知识点</th>
        <th class="toc-page" style="width:60px;text-align:right;">页码</th>
      </tr>
    </thead>
    <tbody>
      ${tocItems}
    </tbody>
  </table>
</div>

<!-- Knowledge point contents -->
${bodyParts.join('\n')}

</body>
</html>`;
}

// Calculate page numbers for TOC by measuring section positions in the browser,
// then inject actual page numbers into the DOM before PDF generation
async function injectPageNumbers(page: any): Promise<void> {
  // Use page.evaluate with a single flat function — no nested functions
  // to avoid esbuild/tsx __name helper injection in browser context
  await page.evaluate(`
    var PAGE_CONTENT_PX = 941;
    var sections = document.querySelectorAll('.kp-section');
    var currentPage = 3;  // cover=1, TOC=2
    var pageMap = {};

    sections.forEach(function(section) {
      var el = section;
      var uuid = el.id.replace('kp-', '');
      pageMap[uuid] = currentPage;

      // Calc pages needed: chunk by h2 breaks
      var totalPages = 0;
      var lastY = el.offsetTop;
      var breaks = el.querySelectorAll('h2');

      breaks.forEach(function(brk) {
        var chunkHeight = brk.offsetTop - lastY;
        if (chunkHeight > 0) totalPages += Math.ceil(chunkHeight / PAGE_CONTENT_PX);
        lastY = brk.offsetTop;
      });

      var finalChunk = el.offsetTop + el.scrollHeight - lastY;
      if (finalChunk > 0) totalPages += Math.ceil(finalChunk / PAGE_CONTENT_PX);
      if (totalPages < 1) totalPages = 1;

      currentPage += totalPages;
    });

    // Write page numbers into TOC
    document.querySelectorAll('.toc-row').forEach(function(row) {
      var uuid = row.dataset.uuid;
      if (uuid && pageMap[uuid] !== undefined) {
        var cell = row.querySelector('.toc-page');
        if (cell) cell.textContent = String(pageMap[uuid]);
      }
    });
  `);
}

let isPdfEngineReady = false;
let sharedBrowser: any = null;

async function getBrowser() {
  if (sharedBrowser && sharedBrowser.isConnected()) return sharedBrowser;
  const puppeteer = await import('puppeteer');
  sharedBrowser = await puppeteer.default.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
  sharedBrowser.on('disconnected', () => { sharedBrowser = null; });
  return sharedBrowser;
}

async function checkPdfDependencies(): Promise<void> {
  if (!KATEX_CSS || KATEX_CSS.trim() === '') {
    throw new Error('KaTeX CSS资源缺失，模板文件不完整');
  }
  
  if (isPdfEngineReady) return;

  let browser;
  try {
    browser = await getBrowser();
    const page = await browser.newPage();
    await page.close();
    isPdfEngineReady = true;
  } catch (err: any) {
    throw new Error(`PDF生成引擎(Puppeteer)或依赖库不可用: ${err.message}`);
  }
}

// Export print HTML
exportRouter.post('/print', async (req, res) => {
  const db = getDb();
  const { uuid } = req.body;
  if (!uuid) {
    res.status(400).json({ success: false, error: 'uuid is required' });
    return;
  }

  const kp = db.prepare('SELECT * FROM knowledge_points WHERE uuid = ?').get(uuid) as any;
  if (!kp) {
    res.status(404).json({ success: false, error: 'Knowledge point not found' });
    return;
  }

  try {
    const html = await renderPrintHtml(kp);
    res.json({ success: true, data: { html } });
  } catch (err: any) {
    res.status(500).json({ success: false, error: `Export failed: ${err.message}` });
  }
});

// Quick-print HTML for an entire category
exportRouter.post('/print-category', async (req, res) => {
  const db = getDb();
  const { category } = req.body as { category?: string };

  if (!category) {
    res.status(400).json({ success: false, error: 'category is required' });
    return;
  }

  const kps = db.prepare(
    'SELECT * FROM knowledge_points WHERE category = ? ORDER BY title ASC',
  ).all(category) as any[];

  if (kps.length === 0) {
    res.status(404).json({ success: false, error: `分类 "${category}" 下没有知识点` });
    return;
  }

  try {
    const html = await renderCategoryHtml(category, kps);
    res.json({ success: true, data: { html } });
  } catch (err: any) {
    res.status(500).json({ success: false, error: `Print export failed: ${err.message}` });
  }
});

// Export PDF
exportRouter.post('/pdf', async (req, res) => {
  const db = getDb();
  const { uuid } = req.body;
  if (!uuid) {
    res.status(400).json({ success: false, error: 'uuid is required' });
    return;
  }

  const kp = db.prepare('SELECT * FROM knowledge_points WHERE uuid = ?').get(uuid) as any;
  if (!kp) {
    res.status(404).json({ success: false, error: 'Knowledge point not found' });
    return;
  }

  const taskId = randomUUID();
  exportTasks.set(taskId, {
    status: 'preparing',
    progress: 0,
    message: '正在初始化...',
  });

  res.json({ success: true, taskId });

  // Run in background
  (async () => {
    try {
      updateTask(taskId, { progress: 10, message: '正在检查 PDF 依赖...', status: 'in_progress' });
      await checkPdfDependencies();

      updateTask(taskId, { progress: 30, message: '正在渲染 HTML...' });
      const browser = await getBrowser();
      const page = await browser.newPage();
      const html = await renderPrintHtml(kp);

      updateTask(taskId, { progress: 60, message: '正在加载页面...' });
      await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 15000 });

      updateTask(taskId, { progress: 80, message: '正在生成 PDF...' });
      const pdf = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '20mm', bottom: '20mm', left: '20mm', right: '20mm' },
        displayHeaderFooter: true,
        headerTemplate: '<div></div>',
        footerTemplate: '<div style="font-size:9px;text-align:center;width:100%;color:#9ca3af;"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
        timeout: 60000,
      });
      await page.close();

      updateTask(taskId, {
        progress: 100,
        status: 'completed',
        message: 'PDF 生成完成',
        pdfBuffer: Buffer.from(pdf),
        filename: kp.title || 'export',
      });

      // Cleanup memory after 5 minutes
      setTimeout(() => exportTasks.delete(taskId), 5 * 60 * 1000);
    } catch (err: any) {
      console.error('[PDF Export Error]:', err);
      updateTask(taskId, { status: 'failed', error: err.message, message: 'PDF导出失败' });
    }
  })();
});

// Export entire category as PDF (book-style with TOC + computed page numbers)
exportRouter.post('/category', async (req, res) => {
  const db = getDb();
  const { category } = req.body as { category?: string };

  if (!category) {
    res.status(400).json({ success: false, error: 'category is required' });
    return;
  }

  const kps = db.prepare(
    'SELECT * FROM knowledge_points WHERE category = ? ORDER BY title ASC',
  ).all(category) as any[];

  if (kps.length === 0) {
    res.status(404).json({ success: false, error: `分类 "${category}" 下没有知识点` });
    return;
  }

  const taskId = randomUUID();
  exportTasks.set(taskId, {
    status: 'preparing',
    progress: 0,
    message: '正在初始化...',
  });

  res.json({ success: true, taskId });

  (async () => {
    try {
      updateTask(taskId, { progress: 5, message: '正在检查 PDF 依赖...', status: 'in_progress' });
      await checkPdfDependencies();

      updateTask(taskId, { progress: 10, message: '正在启动渲染引擎...' });
      const browser = await getBrowser();
      const page = await browser.newPage();
      
      const html = await renderCategoryHtml(category, kps, (p) => {
        updateTask(taskId, { progress: p, message: `正在渲染知识点 (${p}%)...` });
      });
      
      updateTask(taskId, { progress: 55, message: '正在加载文档页面...' });
      await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 30000 });

      updateTask(taskId, { progress: 75, message: '正在计算目录页码...' });
      // Inject computed page numbers into the TOC before generating PDF
      await injectPageNumbers(page);

      updateTask(taskId, { progress: 85, message: '正在生成 PDF 文件...' });
      const pdf = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '20mm', bottom: '20mm', left: '20mm', right: '20mm' },
        displayHeaderFooter: true,
        headerTemplate: '<div></div>',
        footerTemplate: '<div style="font-size:9px;text-align:center;width:100%;color:#9ca3af;"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
        timeout: 60000,
      });
      await page.close();

      updateTask(taskId, {
        progress: 100,
        status: 'completed',
        message: 'PDF 生成完成',
        pdfBuffer: Buffer.from(pdf),
        filename: `${category}-分类合集`,
      });

      // Cleanup memory after 5 minutes
      setTimeout(() => exportTasks.delete(taskId), 5 * 60 * 1000);
    } catch (err: any) {
      console.error('[Category PDF Export Error]:', err);
      updateTask(taskId, { status: 'failed', error: err.message, message: 'PDF导出失败' });
    }
  })();
});

// EventSource endpoint for progress
exportRouter.get('/progress/:taskId', (req, res) => {
  const { taskId } = req.params;
  const task = exportTasks.get(taskId);

  if (!task) {
    res.status(404).json({ error: 'Task not found' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const sendEvent = (data: any) => {
    // Avoid sending buffer over SSE
    const { pdfBuffer, ...safeData } = data;
    res.write(`data: ${JSON.stringify(safeData)}\n\n`);
  };

  sendEvent(task);

  const interval = setInterval(() => {
    const currentTask = exportTasks.get(taskId);
    if (currentTask) {
      sendEvent(currentTask);
      if (currentTask.status === 'completed' || currentTask.status === 'failed') {
        clearInterval(interval);
        res.end();
      }
    } else {
      clearInterval(interval);
      res.end();
    }
  }, 500);

  req.on('close', () => {
    clearInterval(interval);
  });
});

exportRouter.get('/download/:taskId', (req, res) => {
  const { taskId } = req.params;
  const task = exportTasks.get(taskId);

  if (!task || !task.pdfBuffer) {
    res.status(404).json({ error: 'File not found or expired' });
    return;
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(task.filename || 'export')}.pdf"`);
  res.setHeader('Content-Length', task.pdfBuffer.length.toString());
  res.send(task.pdfBuffer);

  // Clean up memory immediately after download
  exportTasks.delete(taskId);
});
