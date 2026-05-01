// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ImportDialog } from './ImportDialog';
import { useUiStore } from '../../stores/uiStore';

vi.mock('../../services/api', () => ({
  knowledgeApi: {
    import: vi.fn(),
  },
}));

import { knowledgeApi } from '../../services/api';

function renderDialog() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <ImportDialog />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('ImportDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useUiStore.setState({
      activeDialog: 'import',
      confirmState: null,
      searchQuery: '',
      categoryFilter: '',
      toastMessage: null,
      categoryExportState: null,
    });
  });

  it('should render dialog with tabs', () => {
    renderDialog();
    expect(screen.getByText('导入知识点')).toBeInTheDocument();
    expect(screen.getByText('粘贴 Markdown')).toBeInTheDocument();
    expect(screen.getByText('选择文件')).toBeInTheDocument();
    expect(screen.getByText('从 URL 导入')).toBeInTheDocument();
  });

  it('should have import button disabled when inputs are empty', () => {
    renderDialog();
    const importBtn = screen.getByText('导入');
    expect(importBtn).toBeDisabled();
  });

  it('should show validation error when trying to submit empty markdown', async () => {
    renderDialog();
    const importBtn = screen.getByText('导入');

    // Button is disabled — clicking it does nothing.
    // We verify the mutation is NOT called.
    const mockImport = vi.mocked(knowledgeApi.import);
    await userEvent.click(importBtn);
    expect(mockImport).not.toHaveBeenCalled();
  });

  it('should show error toast for invalid URL', async () => {
    renderDialog();
    // Switch to URL tab
    const urlTab = screen.getByText('从 URL 导入');
    await userEvent.click(urlTab);

    // Type invalid URL
    const urlInput = screen.getByPlaceholderText('https://oi-wiki.org/dp/knapsack/');
    await userEvent.type(urlInput, 'not-a-url');

    // Click import
    const importBtn = screen.getByText('导入');
    await userEvent.click(importBtn);

    await waitFor(() => {
      expect(useUiStore.getState().toastMessage).toContain('有效的 URL');
    });
  });

  it('should call API with valid URL', async () => {
    const mockImport = vi.mocked(knowledgeApi.import).mockResolvedValue({
      success: true,
      data: { uuid: 'test-uuid-import' },
    } as any);

    renderDialog();
    const urlTab = screen.getByText('从 URL 导入');
    await userEvent.click(urlTab);

    const urlInput = screen.getByPlaceholderText('https://oi-wiki.org/dp/knapsack/');
    await userEvent.clear(urlInput);  // Ensure empty first since default tab is markdown
    await userEvent.type(urlInput, 'https://example.com/page');

    const importBtn = screen.getByText('导入');
    await userEvent.click(importBtn);

    await waitFor(() => {
      expect(mockImport).toHaveBeenCalledWith({ url: 'https://example.com/page' });
    });
  });

  it('should call API with valid markdown', async () => {
    const mockImport = vi.mocked(knowledgeApi.import).mockResolvedValue({
      success: true,
      data: { uuid: 'test-uuid-md' },
    } as any);

    renderDialog();
    const textarea = screen.getByPlaceholderText(/粘贴来自/);
    await userEvent.type(textarea, '# Test content');

    const importBtn = screen.getByText('导入');
    await userEvent.click(importBtn);

    await waitFor(() => {
      expect(mockImport).toHaveBeenCalledWith({ markdown: '# Test content' });
    });
  });

  it('should show error toast on import API failure', async () => {
    vi.mocked(knowledgeApi.import).mockRejectedValue(new Error('Network failure'));

    renderDialog();
    const textarea = screen.getByPlaceholderText(/粘贴来自/);
    await userEvent.type(textarea, '# Test');

    const importBtn = screen.getByText('导入');
    await userEvent.click(importBtn);

    await waitFor(() => {
      expect(useUiStore.getState().toastMessage).toContain('导入失败');
    });
  });

  it('should disable import button when inputs are empty', () => {
    renderDialog();
    const importBtn = screen.getByText('导入');
    expect(importBtn).toBeDisabled();
  });

  it('should close dialog on cancel', async () => {
    useUiStore.setState({ activeDialog: 'import' });
    renderDialog();
    const cancelBtn = screen.getByText('取消');
    await userEvent.click(cancelBtn);
    expect(useUiStore.getState().activeDialog).toBeNull();
  });
});
