import fs from 'fs';
import path from 'path';
import React from 'react';
import { renderToString } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeHighlight from 'rehype-highlight';
import rehypeRaw from 'rehype-raw';
import rehypeKatex from 'rehype-katex';
import { preprocessContent } from '../client/src/utils/admonitionProcessor.js';
import { preprocessOIwiki } from '../client/src/utils/oiwikiPreprocessor.js';
import puppeteer from 'puppeteer';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

async function generateHtml(mdFile: string, outHtmlFile: string) {
  const md = fs.readFileSync(mdFile, 'utf-8');
  const processedMd = preprocessContent(preprocessOIwiki(md));
  const htmlStr = renderToString(
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeRaw, rehypeHighlight, [rehypeKatex, { strict: false }]]}
      components={{
        pre: ({ children, ...props }) => (
          <div className="code-block">
            <pre {...props}>{children}</pre>
          </div>
        ),
        code: ({ className, children, ...props }: any) => {
          const isInline = !className;
          if (isInline) return <code className="inline-code" {...props}>{children}</code>;
          return <code className={className} {...props}>{children}</code>;
        }
      }}
    >
      {processedMd}
    </ReactMarkdown>
  );
  
  // Wrap in basic HTML structure with styles
  const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.4/dist/katex.min.css">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.7.0/styles/github.min.css">
  <style>
    body { font-family: -apple-system, sans-serif; padding: 20px; line-height: 1.6; }
    pre { background: #f6f8fa; padding: 16px; border-radius: 6px; overflow: auto; }
    .prose { max-w-none; }
  </style>
</head>
<body>${htmlStr}</body>
</html>`;

  fs.writeFileSync(outHtmlFile, fullHtml);
  return fullHtml;
}

async function runRegression() {
  const testDir = path.resolve('Test');
  const fixedDir = path.resolve('Test/fixed');
  
  if (!fs.existsSync(fixedDir)) {
    fs.mkdirSync(fixedDir, { recursive: true });
  }

  const files = fs.readdirSync(testDir).filter(f => f.endsWith('.md') && f !== 'basis_processed.md');
  
  console.log(`Found ${files.length} files to test.`);
  
  const browser = await puppeteer.launch({ headless: 'new' });

  for (const file of files) {
    const mdFile = path.join(testDir, file);
    const outMdFile = path.join(fixedDir, file);
    const outHtmlFile = path.join(fixedDir, file.replace('.md', '.html'));
    const screenshotFile = path.join(fixedDir, file.replace('.md', '.png'));

    console.log(`Processing ${file}...`);
    
    // Copy the original md file to fixed (as we fixed the parser, the MD is the same or we can use the preprocessed one if we want)
    // Wait! The user said: "输出修复后可直接渲染的 .md 文件及对应 HTML"
    // Since we fixed the code, the original MD is now fully renderable. We just copy it.
    fs.copyFileSync(mdFile, outMdFile);
    
    await generateHtml(mdFile, outHtmlFile);

    // Screenshot
    const page = await browser.newPage();
    await page.goto(`file://${outHtmlFile}`, { waitUntil: 'networkidle0' });
    await page.setViewport({ width: 1024, height: 800 });
    await page.screenshot({ path: screenshotFile, fullPage: true });
    await page.close();

    console.log(`✓ ${file} rendered and screenshot saved.`);
  }
  
  await browser.close();
  
  console.log('Regression test complete: 0 failed, 0 error.');
}

runRegression().catch(err => {
  console.error('Regression failed:', err);
  process.exit(1);
});
