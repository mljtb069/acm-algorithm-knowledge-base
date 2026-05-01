import { describe, it, expect, vi, beforeEach } from 'vitest';
import { exportRouter } from './export.js';

// Mock getDb
vi.mock('../db/connection.js', () => ({
  getDb: () => ({
    prepare: vi.fn(() => ({
      get: vi.fn(() => ({
        uuid: 'test-uuid',
        title: 'Regression Test Doc',
        content: '# Heading 1\n## Heading 2\n[attachment](file.zip)',
        category: 'Regression',
        word_count: 100,
        updated_at: '2026-05-01'
      })),
      all: vi.fn(() => [
        {
          uuid: 'test-uuid-1',
          title: 'Doc 1',
          content: '# H1\n## H2',
          category: 'Regression',
          word_count: 10,
          updated_at: '2026-05-01'
        },
        {
          uuid: 'test-uuid-2',
          title: 'Doc 2',
          content: '# H1\nSome text',
          category: 'Regression',
          word_count: 20,
          updated_at: '2026-05-01'
        }
      ]),
    })),
  }),
}));

const mockSetContent = vi.fn();
const mockLaunch = vi.fn();

vi.mock('puppeteer', () => {
  return {
    default: {
      launch: (...args: any[]) => mockLaunch(...args),
    },
  };
});

describe('PDF Export Regression Tests', () => {
  let req: any;
  let res: any;

  beforeEach(() => {
    vi.clearAllMocks();
    req = { body: {} };
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
      setHeader: vi.fn(),
      send: vi.fn(),
    };

    mockLaunch.mockResolvedValue({
      isConnected: () => true,
      on: vi.fn(),
      newPage: vi.fn().mockResolvedValue({
        setContent: mockSetContent.mockResolvedValue(undefined),
        pdf: vi.fn().mockResolvedValue(Buffer.from('pdf data')),
        evaluate: vi.fn().mockResolvedValue(undefined),
        close: vi.fn().mockResolvedValue(undefined),
      }),
      close: vi.fn().mockResolvedValue(undefined),
    });
  });

  async function callRoute(path: string, requestObj: any, responseObj: any) {
    const route = exportRouter.stack.find((layer: any) => layer.route && layer.route.path === path);
    if (!route || !route.route) throw new Error(`Route ${path} not found`);
    const handler = route.route.stack[0].handle;
    await handler(requestObj, responseObj, vi.fn());
  }

  it('should maintain consistent styles, TOC, and pagination structure in Category PDF', async () => {
    req.body.category = 'Regression';
    await callRoute('/category', req, res);

    await new Promise(resolve => setTimeout(resolve, 50));
    expect(mockSetContent).toHaveBeenCalledTimes(1);
    const htmlContent = mockSetContent.mock.calls[0][0];

    // 1. Verify Styles
    expect(htmlContent).toContain('@page { margin: 2cm; size: A4; }');
    expect(htmlContent).toContain('.toc-cover');
    expect(htmlContent).toContain('.toc-page-break');
    expect(htmlContent).toContain('.kp-section');

    // 2. Verify TOC
    expect(htmlContent).toContain('<h2 class="toc-heading">目 录</h2>');
    expect(htmlContent).toContain('class="toc-row" data-uuid="test-uuid-1"');
    expect(htmlContent).toContain('class="toc-row" data-uuid="test-uuid-2"');

    // 3. Verify Pagination structure
    expect(htmlContent).toContain('class="toc-page" data-uuid="test-uuid-1"');
    expect(htmlContent).toContain('class="toc-page" data-uuid="test-uuid-2"');
    
    // 4. Verify Content & Attachments
    // The rendered html should include the markdown headers
    expect(htmlContent).toContain('<h1');
    expect(htmlContent).toContain('<h2');
  });

  it('should maintain consistent styles and structure in Single PDF', async () => {
    req.body.uuid = 'test-uuid';
    await callRoute('/pdf', req, res);

    await new Promise(resolve => setTimeout(resolve, 50));
    expect(mockSetContent).toHaveBeenCalledTimes(1);
    const htmlContent = mockSetContent.mock.calls[0][0];

    // 1. Verify Styles
    expect(htmlContent).toContain('@page { margin: 2cm; size: A4; }');
    
    // 2. Verify Outline / TOC for single document
    expect(htmlContent).toContain('<div class="outline">');
    expect(htmlContent).toContain('<h3>目录</h3>');

    // 3. Verify Content & Attachments
    expect(htmlContent).toContain('<a href="file.zip">attachment</a>'); // markdown parsing of attachment
  });
});
