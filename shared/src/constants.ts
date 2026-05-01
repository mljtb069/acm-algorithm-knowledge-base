export const ACM_CATEGORIES = [
  'Uncategorized',
  '基础算法',
  '动态规划',
  '图论',
  '数据结构',
  '数学',
  '字符串',
  '计算几何',
  '搜索',
  '贪心',
] as const;

export const DEFAULT_PAGE_SIZE = 50;
export const MAX_CONTENT_SIZE = 10 * 1024 * 1024; // 10MB
export const MAX_IMPORT_PAGE_SIZE = 5 * 1024 * 1024; // 5MB for HTML imports
export const AUTO_SAVE_DELAY_MS = 2000;
export const SEARCH_DEBOUNCE_MS = 250;
export const ANALYSIS_TIMEOUT_MS = 2000;
