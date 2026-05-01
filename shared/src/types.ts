// ============================================================
// Core domain types for ACM Knowledge Base
// ============================================================

export interface KnowledgePoint {
  id: number;
  uuid: string;
  title: string;
  content: string;
  category: string;
  source: 'manual' | 'oiwiki' | 'import';
  source_url: string | null;
  tags: string[];
  word_count: number;
  char_count: number;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface KnowledgePointSummary {
  uuid: string;
  title: string;
  category: string;
  tags: string[];
  is_favorite: boolean;
  word_count: number;
  updated_at: string;
}

export interface OutlineItem {
  id: number;
  level: number;
  heading_text: string;
  anchor_id: string;
  number_path: string;
  sort_order: number;
  parent_id: number | null;
  children: OutlineItem[];
}

export interface Tag {
  id: number;
  name: string;
  color: string;
  created_at: string;
}

export interface Backup {
  id: number;
  filename: string;
  file_path: string;
  file_size: number;
  entry_count: number;
  type: 'manual' | 'auto';
  created_at: string;
}

export interface CodeBlockInfo {
  language: string;
  lineCount: number;
  startLine: number;
}

export interface HeadingNode {
  level: number;
  text: string;
  anchor: string;
  number_path: string;
}

// ============================================================
// API types
// ============================================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
}

export interface KnowledgeListQuery {
  page?: number;
  limit?: number;
  category?: string;
  sort?: 'updated' | 'created' | 'title';
  search?: string;
  favorite?: boolean;
}

export interface CreateKnowledgeInput {
  title: string;
  content?: string;
  category?: string;
  tags?: string[];
}

export interface UpdateKnowledgeInput {
  title?: string;
  content?: string;
  category?: string;
  tags?: string[];
  is_favorite?: boolean;
}

export interface AnalysisResult {
  title: string | null;
  headings: HeadingNode[];
  outline: OutlineItem[];
  codeBlocks: CodeBlockInfo[];
  wordCount: number;
  charCount: number;
  suggestedCategory: string | null;
}

export interface SearchResult {
  uuid: string;
  title: string;
  snippet: string;
  category: string;
  updated_at: string;
}

export interface ImportInput {
  url?: string;
  markdown?: string;
}

export interface StatsData {
  totalKnowledgePoints: number;
  totalCategories: number;
  totalTags: number;
  totalWords: number;
  categoryDistribution: { category: string; count: number }[];
}
