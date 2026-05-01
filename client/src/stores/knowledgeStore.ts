import { create } from 'zustand';

type ReadingMode = 'single' | 'continuous' | 'chapter';

interface KnowledgeStore {
  selectedUuid: string | null;
  isDirty: boolean;
  editorMode: 'edit' | 'preview';
  readingMode: ReadingMode;
  sidebarOpen: boolean;
  outlineOpen: boolean;
  sidebarWidth: number;
  outlineWidth: number;

  selectPage: (uuid: string | null) => void;
  setDirty: (dirty: boolean) => void;
  setEditorMode: (mode: 'edit' | 'preview') => void;
  setReadingMode: (mode: ReadingMode) => void;
  toggleSidebar: () => void;
  toggleOutline: () => void;
  setSidebarWidth: (w: number) => void;
  setOutlineWidth: (w: number) => void;
}

export const useKnowledgeStore = create<KnowledgeStore>((set) => ({
  selectedUuid: null,
  isDirty: false,
  editorMode: 'edit',
  readingMode: 'single',
  sidebarOpen: true,
  outlineOpen: true,
  sidebarWidth: 260,
  outlineWidth: 240,

  selectPage: (uuid) => set({ selectedUuid: uuid, isDirty: false }),
  setDirty: (dirty) => set({ isDirty: dirty }),
  setEditorMode: (mode) => set({ editorMode: mode }),
  setReadingMode: (mode) => set({ readingMode: mode, editorMode: mode === 'single' ? 'edit' : 'preview' }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  toggleOutline: () => set((s) => ({ outlineOpen: !s.outlineOpen })),
  setSidebarWidth: (w) => set({ sidebarWidth: Math.max(180, Math.min(w, 480)) }),
  setOutlineWidth: (w) => set({ outlineWidth: Math.max(160, Math.min(w, 400)) }),
}));
