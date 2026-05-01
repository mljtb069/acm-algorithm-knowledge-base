import { create } from 'zustand';

type DialogType = 'import' | 'export' | 'backup' | 'confirmDelete' | 'tagManager' | 'categoryManager' | 'categoryExport' | 'categoryKnowledgeManager' | null;

interface CategoryExportState {
  category: string;
}

interface UiStore {
  activeDialog: DialogType;
  confirmState: ConfirmState | null;
  searchQuery: string;
  categoryFilter: string;
  toastMessage: string | null;
  categoryExportState: CategoryExportState | null;
  manageCategory: string | null;

  openDialog: (dialog: DialogType) => void;
  closeDialog: () => void;
  showConfirm: (title: string, message: string, onConfirm: () => void) => void;
  clearConfirm: () => void;
  setSearchQuery: (q: string) => void;
  setCategoryFilter: (cat: string) => void;
  showToast: (msg: string) => void;
  clearToast: () => void;
  openCategoryExport: (category: string) => void;
  setManageCategory: (category: string | null) => void;
}

interface ConfirmState {
  title: string;
  message: string;
  onConfirm: () => void;
}

export const useUiStore = create<UiStore>((set) => ({
  activeDialog: null,
  confirmState: null,
  searchQuery: '',
  categoryFilter: '',
  toastMessage: null,
  categoryExportState: null,
  manageCategory: null,

  openDialog: (dialog) => set({ activeDialog: dialog }),
  closeDialog: () => set({ activeDialog: null, categoryExportState: null }),
  showConfirm: (title, message, onConfirm) => set({ confirmState: { title, message, onConfirm }, activeDialog: 'confirmDelete' }),
  clearConfirm: () => set({ confirmState: null }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  setCategoryFilter: (cat) => set({ categoryFilter: cat }),
  showToast: (msg) => set({ toastMessage: msg }),
  clearToast: () => set({ toastMessage: null }),
  openCategoryExport: (category) => set({ activeDialog: 'categoryExport', categoryExportState: { category } }),
  setManageCategory: (category) => set({ manageCategory: category }),
}));
