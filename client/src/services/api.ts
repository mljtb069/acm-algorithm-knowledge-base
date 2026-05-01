import type {
  ApiResponse,
  PaginatedResponse,
  KnowledgePoint,
  KnowledgePointSummary,
  KnowledgeListQuery,
  CreateKnowledgeInput,
  UpdateKnowledgeInput,
  OutlineItem,
  Tag,
  AnalysisResult,
  SearchResult,
  Backup,
  StatsData,
  ImportInput,
} from 'shared/types';

const BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return res.json();
}

function buildQuery(params: Record<string, any>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

// Knowledge Points
export const knowledgeApi = {
  list(query: KnowledgeListQuery = {}): Promise<ApiResponse<PaginatedResponse<KnowledgePointSummary>>> {
    return request(`/knowledge${buildQuery(query)}`);
  },

  getByUuid(uuid: string): Promise<ApiResponse<KnowledgePoint>> {
    return request(`/knowledge/${uuid}`);
  },

  create(input: CreateKnowledgeInput): Promise<ApiResponse<KnowledgePoint>> {
    return request('/knowledge', { method: 'POST', body: JSON.stringify(input) });
  },

  update(uuid: string, input: UpdateKnowledgeInput): Promise<ApiResponse<KnowledgePoint>> {
    return request(`/knowledge/${uuid}`, { method: 'PUT', body: JSON.stringify(input) });
  },

  delete(uuid: string): Promise<ApiResponse<{ deleted: boolean }>> {
    return request(`/knowledge/${uuid}`, { method: 'DELETE' });
  },

  analyze(content: string): Promise<ApiResponse<AnalysisResult>> {
    return request('/knowledge/analyze', { method: 'POST', body: JSON.stringify({ content }) });
  },

  import(input: ImportInput): Promise<ApiResponse<KnowledgePoint>> {
    return request('/knowledge/import', { method: 'POST', body: JSON.stringify(input) });
  },
};

// Outline
export const outlineApi = {
  getByUuid(uuid: string): Promise<ApiResponse<{ items: OutlineItem[] }>> {
    return request(`/outline/${uuid}`);
  },

  regenerate(uuid: string): Promise<ApiResponse<{ items: OutlineItem[] }>> {
    return request(`/outline/${uuid}/regenerate`, { method: 'PUT' });
  },
};

// Tags
export const tagsApi = {
  list(): Promise<ApiResponse<Tag[]>> {
    return request('/tags');
  },

  create(name: string, color?: string): Promise<ApiResponse<Tag>> {
    return request('/tags', { method: 'POST', body: JSON.stringify({ name, color }) });
  },

  update(id: number, data: { name?: string; color?: string }): Promise<ApiResponse<Tag>> {
    return request(`/tags/${id}`, { method: 'PUT', body: JSON.stringify(data) });
  },

  delete(id: number): Promise<ApiResponse<{ deleted: boolean }>> {
    return request(`/tags/${id}`, { method: 'DELETE' });
  },
};

// Search
export const searchApi = {
  search(q: string, limit = 20): Promise<ApiResponse<{ items: SearchResult[]; total: number }>> {
    return request(`/search${buildQuery({ q, limit })}`);
  },
};

// Export
export const exportApi = {
  printHtml(uuid: string): Promise<ApiResponse<{ html: string }>> {
    return request('/export/print', { method: 'POST', body: JSON.stringify({ uuid }) });
  },

  printCategoryHtml(category: string): Promise<ApiResponse<{ html: string }>> {
    return request('/export/print-category', { method: 'POST', body: JSON.stringify({ category }) });
  },

  async pdf(uuid: string): Promise<{ taskId: string }> {
    const res = await fetch(`${BASE}/export/pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ uuid }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || '导出失败');
    }
    return res.json();
  },

  async category(category: string): Promise<{ taskId: string }> {
    const res = await fetch(`${BASE}/export/category`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ category }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.error || '导出失败');
    }
    return res.json();
  },

  getDownloadUrl(taskId: string): string {
    return `${BASE}/export/download/${taskId}`;
  }
};

// Backup
export const backupApi = {
  list(): Promise<ApiResponse<Backup[]>> {
    return request('/backup');
  },

  create(type = 'manual'): Promise<ApiResponse<Backup>> {
    return request('/backup', { method: 'POST', body: JSON.stringify({ type }) });
  },

  restore(id: number): Promise<ApiResponse<{ restored: boolean; knowledgePoints: number }>> {
    return request(`/backup/${id}/restore`, { method: 'POST' });
  },

  delete(id: number): Promise<ApiResponse<{ deleted: boolean }>> {
    return request(`/backup/${id}`, { method: 'DELETE' });
  },

  getDownloadUrl(id: number): string {
    return `${BASE}/backup/${id}/download`;
  },
};

// Categories
export const categoriesApi = {
  list(): Promise<ApiResponse<{ name: string; count: number }[]>> {
    return request('/categories');
  },

  create(name: string): Promise<ApiResponse<{ name: string; created: boolean }>> {
    return request('/categories', { method: 'POST', body: JSON.stringify({ name }) });
  },

  rename(oldName: string, newName: string): Promise<ApiResponse<{ renamed: number }>> {
    return request('/categories/rename', { method: 'POST', body: JSON.stringify({ oldName, newName }) });
  },

  delete(name: string): Promise<ApiResponse<{ moved: number }>> {
    return request('/categories/delete', { method: 'POST', body: JSON.stringify({ name }) });
  },

  getKnowledge(category: string): Promise<ApiResponse<Array<{ uuid: string; title: string; category: string; tags_csv: string; is_favorite: boolean; word_count: number; updated_at: string }>>> {
    return request(`/categories/${encodeURIComponent(category)}/knowledge`);
  },

  deleteKnowledgePoints(category: string, uuids?: string[], all?: boolean): Promise<ApiResponse<{ deleted: number }>> {
    return request('/categories/delete-knowledge-points', {
      method: 'POST',
      body: JSON.stringify({ category, uuids, all }),
    });
  },

  transferKp(fromCategory: string, toCategory: string, uuids?: string[], all?: boolean): Promise<ApiResponse<{ transferred: number }>> {
    return request('/categories/transfer-kp', {
      method: 'POST',
      body: JSON.stringify({ fromCategory, toCategory, uuids, all }),
    });
  },
};

// Stats
export const statsApi = {
  get(): Promise<ApiResponse<StatsData>> {
    return request('/stats');
  },
};
