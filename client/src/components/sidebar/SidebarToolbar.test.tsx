// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SidebarToolbar } from './SidebarToolbar';
import { useUiStore } from '../../stores/uiStore';

// Mock API module
vi.mock('../../services/api', () => ({
  knowledgeApi: {
    create: vi.fn(),
  },
}));

import { knowledgeApi } from '../../services/api';

function renderWithProviders() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <SidebarToolbar />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('SidebarToolbar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useUiStore.setState({
      activeDialog: null,
      confirmState: null,
      searchQuery: '',
      categoryFilter: '',
      toastMessage: null,
      categoryExportState: null,
    });
  });

  it('should render 新建, 导入, and backup buttons', () => {
    renderWithProviders();
    expect(screen.getByText('新建')).toBeInTheDocument();
    expect(screen.getByText('导入')).toBeInTheDocument();
    // Backup button has no text, just an icon with title
    expect(screen.getByTitle('备份管理')).toBeInTheDocument();
  });

  it('should call create API on 新建 click', async () => {
    const mockCreate = vi.mocked(knowledgeApi.create).mockResolvedValue({
      success: true,
      data: { uuid: 'test-uuid-new' },
    } as any);

    renderWithProviders();
    const btn = screen.getByText('新建');
    await userEvent.click(btn);

    expect(mockCreate).toHaveBeenCalledWith({ title: '未命名知识点' });
  });

  it('should show toast on create error', async () => {
    vi.mocked(knowledgeApi.create).mockRejectedValue(new Error('Server error'));

    renderWithProviders();
    const btn = screen.getByText('新建');
    await userEvent.click(btn);

    await waitFor(() => {
      const state = useUiStore.getState();
      expect(state.toastMessage).toContain('创建失败');
    });
  });

  it('should open import dialog on 导入 click', async () => {
    renderWithProviders();
    const btn = screen.getByText('导入');
    await userEvent.click(btn);

    expect(useUiStore.getState().activeDialog).toBe('import');
  });

  it('should open backup dialog on backup button click', async () => {
    renderWithProviders();
    const btn = screen.getByTitle('备份管理');
    await userEvent.click(btn);

    expect(useUiStore.getState().activeDialog).toBe('backup');
  });

  it('should disable 新建 button while mutation is pending', async () => {
    // Make the mutation hang
    vi.mocked(knowledgeApi.create).mockReturnValue(
      new Promise(() => {}) // never resolves
    );

    renderWithProviders();
    const btn = screen.getByText('新建');
    await userEvent.click(btn);

    // After clicking, the mutation starts and button should be disabled
    expect(btn).toBeDisabled();
  });
});
