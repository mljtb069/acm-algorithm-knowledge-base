import { useState, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useKnowledgeStore } from '../../stores/knowledgeStore';
import { useUiStore } from '../../stores/uiStore';
import { statsApi } from '../../services/api';
import { Save, Eye, Edit3, Trash2, FileDown, PanelRight, Menu, BookOpen, Columns, FileText } from 'lucide-react';

interface EditorToolbarProps {
  title: string;
  category: string;
  wordCount: number;
  isDirty: boolean;
  isSaving: boolean;
  onSave: () => void;
  onDelete: () => void;
  onTitleChange: (title: string) => void;
  onCategoryChange: (category: string) => void;
}

export function EditorToolbar({ title, category, wordCount, isDirty, isSaving, onSave, onDelete, onTitleChange, onCategoryChange }: EditorToolbarProps) {
  const editorMode = useKnowledgeStore(s => s.editorMode);
  const setEditorMode = useKnowledgeStore(s => s.setEditorMode);
  const readingMode = useKnowledgeStore(s => s.readingMode);
  const setReadingMode = useKnowledgeStore(s => s.setReadingMode);
  const sidebarOpen = useKnowledgeStore(s => s.sidebarOpen);
  const toggleSidebar = useKnowledgeStore(s => s.toggleSidebar);
  const outlineOpen = useKnowledgeStore(s => s.outlineOpen);
  const toggleOutline = useKnowledgeStore(s => s.toggleOutline);
  const openDialog = useUiStore(s => s.openDialog);

  // Title inline editing
  const [editingTitle, setEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState(title);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftTitle(title);
    setEditingTitle(false);
  }, [title]);

  useEffect(() => {
    if (editingTitle && titleInputRef.current) {
      titleInputRef.current.focus();
      titleInputRef.current.select();
    }
  }, [editingTitle]);

  const commitTitle = () => {
    const trimmed = draftTitle.trim();
    if (trimmed && trimmed !== title) {
      onTitleChange(trimmed);
    } else {
      setDraftTitle(title);
    }
    setEditingTitle(false);
  };

  // Category editing
  const [editingCategory, setEditingCategory] = useState(false);
  const [draftCategory, setDraftCategory] = useState(category);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const categoryRef = useRef<HTMLDivElement>(null);

  const { data: statsData } = useQuery({
    queryKey: ['stats'],
    queryFn: () => statsApi.get().then(r => r.data!),
  });

  const categories = statsData?.categoryDistribution?.map(d => d.category) || [];

  useEffect(() => {
    setDraftCategory(category);
  }, [category]);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (categoryRef.current && !categoryRef.current.contains(e.target as Node)) {
        setCategoryOpen(false);
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const commitCategory = (cat: string) => {
    if (cat !== category) {
      onCategoryChange(cat);
    }
    setCategoryOpen(false);
    setEditingCategory(false);
  };

  const readingModeLabels: Record<string, { label: string; icon: React.ReactNode }> = {
    single: { label: '单页', icon: <FileText size={14} /> },
    continuous: { label: '连续', icon: <Columns size={14} /> },
    chapter: { label: '章节', icon: <BookOpen size={14} /> },
  };

  const cycleReadingMode = () => {
    const modes: Array<'single' | 'continuous' | 'chapter'> = ['single', 'continuous', 'chapter'];
    const idx = modes.indexOf(readingMode);
    setReadingMode(modes[(idx + 1) % modes.length]);
  };

  const isReadOnly = readingMode !== 'single';

  return (
    <div className="h-11 flex items-center justify-between px-4 border-b border-border bg-white flex-shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={toggleSidebar}
          className="p-1 rounded hover:bg-gray-100 text-gray-500"
          title={sidebarOpen ? '关闭侧栏' : '打开侧栏'}
        >
          <Menu size={16} />
        </button>
        <div className="min-w-0">
          {/* Title: inline editable */}
          <div className="flex items-center gap-2">
            {editingTitle ? (
              <input
                ref={titleInputRef}
                value={draftTitle}
                onChange={e => setDraftTitle(e.target.value)}
                onBlur={commitTitle}
                onKeyDown={e => {
                  if (e.key === 'Enter') commitTitle();
                  if (e.key === 'Escape') { setDraftTitle(title); setEditingTitle(false); }
                }}
                className="text-sm font-semibold text-gray-800 border border-primary rounded px-1.5 py-0.5 outline-none
                           focus:ring-2 focus:ring-primary/20 min-w-[200px]"
              />
            ) : (
              <h1
                className="text-sm font-semibold text-gray-800 truncate max-w-[300px] cursor-pointer hover:text-primary hover:bg-gray-50 rounded px-1.5 py-0.5 -ml-1.5 transition-colors"
                onClick={() => setEditingTitle(true)}
                title="点击编辑标题"
              >
                {title}
              </h1>
            )}
            {isDirty && !isReadOnly && (
              <span className="w-2 h-2 rounded-full bg-orange-400 flex-shrink-0" title="未保存" />
            )}
          </div>
          {/* Category + word count */}
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <div className="relative" ref={categoryRef}>
              {editingCategory ? (
                <input
                  value={draftCategory}
                  onChange={e => setDraftCategory(e.target.value)}
                  onBlur={() => commitCategory(draftCategory)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') commitCategory(draftCategory);
                    if (e.key === 'Escape') { setDraftCategory(category); setEditingCategory(false); }
                  }}
                  className="text-xs border border-primary rounded px-1 py-0 outline-none focus:ring-2 focus:ring-primary/20 w-24"
                  autoFocus
                />
              ) : (
                <button
                  onClick={() => setCategoryOpen(!categoryOpen)}
                  className="cursor-pointer hover:text-primary hover:bg-gray-100 rounded px-1 py-0 transition-colors"
                  title="点击切换分类"
                >
                  {category}
                </button>
              )}
              {categoryOpen && (
                <div className="absolute top-full left-0 mt-1 bg-white border border-border rounded-md shadow-lg z-50 max-h-40 overflow-y-auto min-w-[120px]">
                  {categories.map(cat => (
                    <button
                      key={cat}
                      onClick={() => commitCategory(cat)}
                      className={`w-full text-left px-3 py-1.5 text-xs hover:bg-gray-50 transition-colors ${
                        cat === category ? 'text-primary font-medium bg-blue-50' : 'text-gray-600'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                  <div className="border-t border-border">
                    <button
                      onClick={() => { setCategoryOpen(false); setEditingCategory(true); }}
                      className="w-full text-left px-3 py-1.5 text-xs text-gray-400 hover:bg-gray-50 transition-colors"
                    >
                      + 新建分类
                    </button>
                  </div>
                </div>
              )}
            </div>
            <span>·</span>
            <span>{wordCount.toLocaleString()} 字</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1">
        {/* Reading mode toggle */}
        <button
          onClick={cycleReadingMode}
          className="flex items-center gap-1 px-2 py-1 text-xs text-gray-500 hover:bg-gray-100 rounded transition-colors"
          title={`阅读模式: ${readingModeLabels[readingMode].label} (点击切换)`}
        >
          {readingModeLabels[readingMode].icon}
          {readingModeLabels[readingMode].label}
        </button>

        {/* Edit/Preview toggle (only in single mode) */}
        {readingMode === 'single' && (
          <>
            {editorMode === 'edit' ? (
              <button
                onClick={() => setEditorMode('preview')}
                className="flex items-center gap-1 px-2 py-1 text-xs text-gray-500 hover:bg-gray-100 rounded transition-colors"
                title="预览模式"
              >
                <Eye size={14} />
                预览
              </button>
            ) : (
              <button
                onClick={() => setEditorMode('edit')}
                className="flex items-center gap-1 px-2 py-1 text-xs text-primary bg-blue-50 hover:bg-blue-100 rounded transition-colors"
                title="编辑模式"
              >
                <Edit3 size={14} />
                编辑
              </button>
            )}
          </>
        )}

        {/* Save (only in single edit mode) */}
        {readingMode === 'single' && (
          <button
            onClick={onSave}
            disabled={isSaving || !isDirty}
            className="flex items-center gap-1 px-2 py-1 text-xs text-gray-500 hover:bg-gray-100 rounded transition-colors disabled:opacity-30"
            title="保存 (Ctrl+S)"
          >
            <Save size={14} />
            {isSaving ? '保存中...' : '保存'}
          </button>
        )}

        <button
          onClick={() => openDialog('export')}
          className="flex items-center gap-1 px-2 py-1 text-xs text-gray-500 hover:bg-gray-100 rounded transition-colors"
          title="导出"
        >
          <FileDown size={14} />
          导出
        </button>

        <button
          onClick={toggleOutline}
          className={`flex items-center gap-1 px-2 py-1 text-xs rounded transition-colors ${
            outlineOpen ? 'text-primary bg-blue-50' : 'text-gray-500 hover:bg-gray-100'
          }`}
          title="大纲"
        >
          <PanelRight size={14} />
          大纲
        </button>

        {readingMode === 'single' && (
          <button
            onClick={onDelete}
            className="flex items-center gap-1 px-2 py-1 text-xs text-red-400 hover:bg-red-50 rounded transition-colors ml-2"
            title="删除"
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
