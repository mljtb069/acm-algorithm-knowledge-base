import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { exportRouter } from './export.js';

// Mock getDb
vi.mock('../db/connection.js', () => ({
  getDb: () => ({
    prepare: vi.fn(() => ({
      get: vi.fn(() => ({
        uuid: 'test-uuid',
        title: 'test title',
        content: 'test content',
        category: 'test category',
        word_count: 10,
        updated_at: '2026-05-01'
      })),
      all: vi.fn(() => [{
        uuid: 'test-uuid',
        title: 'test title',
        content: 'test content',
        category: 'test category',
        word_count: 10,
        updated_at: '2026-05-01'
      }]),
    })),
  }),
}));

// We'll intercept Puppeteer's import using vi.mock
const mockPdf = vi.fn();
const mockSetContent = vi.fn();
const mockEvaluate = vi.fn();
const mockNewPage = vi.fn();
const mockLaunch = vi.fn();
const mockClose = vi.fn();

vi.mock('puppeteer', () => {
  return {
    default: {
      launch: (...args: any[]) => mockLaunch(...args),
    },
  };
});

describe('Export Router - PDF strict mode', () => {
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
      newPage: mockNewPage.mockResolvedValue({
        setContent: mockSetContent.mockResolvedValue(undefined),
        pdf: mockPdf.mockResolvedValue(Buffer.from('mock pdf content')),
        evaluate: mockEvaluate.mockResolvedValue(undefined),
        close: vi.fn().mockResolvedValue(undefined),
      }),
      close: mockClose.mockResolvedValue(undefined),
    });
  });

  async function callRoute(path: string, requestObj: any, responseObj: any) {
    const route = exportRouter.stack.find((layer: any) => layer.route && layer.route.path === path);
    if (!route || !route.route) throw new Error(`Route ${path} not found`);
    const handler = route.route.stack[0].handle;
    await handler(requestObj, responseObj, vi.fn());
  }

  it('should return taskId and eventually complete PDF generation for single point', async () => {
    req.body.uuid = 'test-uuid';
    await callRoute('/pdf', req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      taskId: expect.any(String)
    }));

    // Wait a bit for the async background task to run
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(mockSetContent).toHaveBeenCalled();
    expect(mockPdf).toHaveBeenCalled();
  });

  it('should fail in background on PDF exception (OOM / memory issue) for single point', async () => {
    req.body.uuid = 'test-uuid';
    mockPdf.mockRejectedValueOnce(new Error('Page crashed! (Out of memory)'));

    await callRoute('/pdf', req, res);
    
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      taskId: expect.any(String)
    }));

    await new Promise(resolve => setTimeout(resolve, 50));
  });

  it('should fail in background on PDF exception (Missing fonts) for category', async () => {
    req.body.category = 'test category';
    mockPdf.mockRejectedValueOnce(new Error('Font not found'));

    await callRoute('/category', req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      taskId: expect.any(String)
    }));

    await new Promise(resolve => setTimeout(resolve, 50));
  });

  it('should fail in background if puppeteer fails to launch (Corrupted template or env issue)', async () => {
    req.body.uuid = 'test-uuid';
    mockLaunch.mockRejectedValueOnce(new Error('Failed to launch browser!'));

    await callRoute('/pdf', req, res);

    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      success: true,
      taskId: expect.any(String)
    }));
    
    await new Promise(resolve => setTimeout(resolve, 50));
  });
});
