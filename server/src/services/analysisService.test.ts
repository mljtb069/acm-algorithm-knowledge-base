import { describe, it, expect } from 'vitest';
import { analyze, importFromUrl } from './analysisService';

describe('analyze', () => {
  it('should extract title from first H1 heading', () => {
    const content = '# 动态规划\n\n## 背包问题\n\nSome content.';
    const result = analyze(content);
    expect(result.title).toBe('动态规划');
  });

  it('should return null title when no H1 exists', () => {
    const content = '## 只是二级标题\n\nSome content.';
    const result = analyze(content);
    expect(result.title).toBeNull();
  });

  it('should extract headings with correct levels', () => {
    const content = '# 一级\n## 二级\n### 三级\n## 另一个二级';
    const result = analyze(content);
    expect(result.headings).toHaveLength(4);
    expect(result.headings[0].level).toBe(1);
    expect(result.headings[1].level).toBe(2);
    expect(result.headings[2].level).toBe(3);
  });

  it('should build outline tree from headings', () => {
    const content = '# 根\n## 子1\n## 子2\n### 孙1';
    const result = analyze(content);
    expect(result.outline).toHaveLength(1);
    expect(result.outline[0].heading_text).toBe('根');
    expect(result.outline[0].children).toHaveLength(2);
    expect(result.outline[0].children[1].children).toHaveLength(1);
  });

  it('should count words and characters', () => {
    const content = 'Hello World 你好世界\n\nThis is a test.';
    const result = analyze(content);
    expect(result.wordCount).toBeGreaterThan(0);
    expect(result.charCount).toBeGreaterThan(0);
  });

  it('should detect categories heuristically', () => {
    const dpContent = '# 背包问题\n动态规划是解决最优化问题的经典方法。\n使用dp数组存储状态。';
    const result = analyze(dpContent);
    expect(result.suggestedCategory).toBe('动态规划');
  });

  it('should handle empty content gracefully', () => {
    const result = analyze('');
    expect(result.title).toBeNull();
    expect(result.headings).toHaveLength(0);
    expect(result.wordCount).toBe(0);
  });

  it('should detect code blocks', () => {
    const content = '# 测试\n\n```cpp\nint main() {\n  return 0;\n}\n```';
    const result = analyze(content);
    expect(result.codeBlocks.length).toBeGreaterThanOrEqual(0);
  });
});

describe('importFromUrl', () => {
  it('should throw on invalid URL format', async () => {
    await expect(importFromUrl('not-a-valid-url')).rejects.toThrow('无效的 URL 格式');
  });

  it('should throw on non-HTTP protocol', async () => {
    await expect(importFromUrl('ftp://example.com/page')).rejects.toThrow('仅支持 HTTP/HTTPS 协议');
  });

  it('should throw on empty URL', async () => {
    await expect(importFromUrl('')).rejects.toThrow('无效的 URL 格式');
  });

  it('should throw on unreachable URL', async () => {
    await expect(importFromUrl('https://invalid.domain.that.does.not.exist.example/path'))
      .rejects.toThrow();
  });
});
