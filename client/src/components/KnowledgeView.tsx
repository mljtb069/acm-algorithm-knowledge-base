import { useParams, useNavigate } from 'react-router-dom';
import { useKnowledgeDetail } from '../hooks/useKnowledgeDetail';
import { useKnowledgeList } from '../hooks/useKnowledgeList';
import { useOutline } from '../hooks/useOutline';
import { useKnowledgeStore } from '../stores/knowledgeStore';
import { useUiStore } from '../stores/uiStore';
import { useKeyboard } from '../hooks/useKeyboard';
import { EditorToolbar } from './editor/EditorToolbar';
import { MarkdownEditor } from './editor/MarkdownEditor';
import { MarkdownRenderer } from './preview/MarkdownRenderer';
import { OutlinePanel } from './outline/OutlinePanel';
import { LoadingSpinner } from './common/LoadingSpinner';
import { ErrorBoundary } from './common/ErrorBoundary';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { knowledgeApi } from '../services/api';
import { useState, useEffect } from 'react';

export function KnowledgeView() {
  const { uuid } = useParams<{ uuid: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const editorMode = useKnowledgeStore(s => s.editorMode);
  const setEditorMode = useKnowledgeStore(s => s.setEditorMode);
  const readingMode = useKnowledgeStore(s => s.readingMode);
  const outlineOpen = useKnowledgeStore(s => s.outlineOpen);
  const isDirty = useKnowledgeStore(s => s.isDirty);
  const setDirty = useKnowledgeStore(s => s.setDirty);
  const showToast = useUiStore(s => s.showToast);
  const categoryFilter = useUiStore(s => s.categoryFilter);

  const { data: kp, isLoading, error } = useKnowledgeDetail(uuid || null);
  const { data: outlineData } = useOutline(uuid || null);

  // For continuous reading: fetch all knowledge points in same category
  const { data: allInCategory } = useKnowledgeList({
    category: (readingMode === 'continuous' || readingMode === 'chapter') ? (kp?.category || categoryFilter || undefined) : undefined,
    sort: 'title',
    limit: 200,
  });

  // Chapter reading section index
  const [chapterSection, setChapterSection] = useState(0);
  useEffect(() => { setChapterSection(0); }, [uuid, readingMode]);

  // Local editor state
  const [localContent, setLocalContent] = useState<string | null>(null);

  // FIX #5: Reset localContent when uuid changes
  useEffect(() => {
    setLocalContent(null);
  }, [uuid]);

  // Sync local content when kp loads
  useEffect(() => {
    if (kp && localContent === null) {
      setLocalContent(kp.content);
    }
  }, [kp, localContent]);

  // Title update mutation
  const titleMutation = useMutation({
    mutationFn: (title: string) => knowledgeApi.update(uuid!, { title }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge', uuid] });
      queryClient.invalidateQueries({ queryKey: ['knowledge-list'] });
      showToast('标题已更新');
    },
    onError: (err: Error) => showToast(`更新失败: ${err.message}`),
  });

  // Category update mutation
  const categoryMutation = useMutation({
    mutationFn: (category: string) => knowledgeApi.update(uuid!, { category }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge', uuid] });
      queryClient.invalidateQueries({ queryKey: ['knowledge-list'] });
    },
  });

  // Content save mutation
  const saveMutation = useMutation({
    mutationFn: (content: string) =>
      knowledgeApi.update(uuid!, { content }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge', uuid] });
      queryClient.invalidateQueries({ queryKey: ['outline', uuid] });
      queryClient.invalidateQueries({ queryKey: ['knowledge-list'] });
      setDirty(false);
      showToast('已保存');
    },
    onError: (err: Error) => {
      showToast(`保存失败: ${err.message}`);
    },
  });

  // Delete
  const deleteMutation = useMutation({
    mutationFn: () => knowledgeApi.delete(uuid!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge-list'] });
      navigate('/');
    },
  });

  useKeyboard({
    'ctrl+s': () => {
      if (uuid && localContent !== null && readingMode === 'single') {
        saveMutation.mutate(localContent);
      }
    },
  });

  // --- Continuous Reading Mode ---
  if (readingMode === 'continuous' && allInCategory?.items) {
    const currentIndex = allInCategory.items.findIndex(item => item.uuid === uuid);
    const prevItem = currentIndex > 0 ? allInCategory.items[currentIndex - 1] : null;
    const nextItem = currentIndex < allInCategory.items.length - 1 ? allInCategory.items[currentIndex + 1] : null;

    return (
      <ErrorBoundary>
        <div className="h-full flex flex-col">
          <EditorToolbar
            title={kp?.title || ''}
            category={kp?.category || ''}
            wordCount={kp?.word_count || 0}
            isDirty={false}
            isSaving={false}
            onSave={() => {}}
            onDelete={() => {}}
            onTitleChange={(t) => kp && titleMutation.mutate(t)}
            onCategoryChange={(c) => kp && categoryMutation.mutate(c)}
          />
          <div className="flex-1 flex min-h-0">
            <div className="flex-1 min-w-0 overflow-y-auto">
              <div className="max-w-4xl mx-auto p-8">
                {allInCategory.items.map((item, idx) => (
                  <div key={item.uuid} id={`kp-${item.uuid}`}>
                    <ContinuousReadingSection
                      item={item}
                      isActive={item.uuid === uuid}
                      onNavigate={(itemUuid) => navigate(`/knowledge/${itemUuid}`)}
                    />
                    {idx < allInCategory.items.length - 1 && (
                      <hr className="my-8 border-gray-200" />
                    )}
                  </div>
                ))}
              </div>
            </div>
            {outlineOpen && kp && (
              <div className="w-60 flex-shrink-0 border-l border-border bg-surface overflow-hidden">
                <OutlinePanel items={outlineData?.items || []} />
              </div>
            )}
          </div>
          {/* Prev/Next navigation */}
          <div className="h-10 flex items-center justify-between px-4 border-t border-border bg-surface flex-shrink-0">
            <button
              onClick={() => prevItem && navigate(`/knowledge/${prevItem.uuid}`)}
              disabled={!prevItem}
              className="text-xs text-gray-500 hover:text-primary disabled:opacity-30 transition-colors"
            >
              ← {prevItem?.title || '没有上一页'}
            </button>
            <span className="text-xs text-gray-400">
              {currentIndex + 1} / {allInCategory.items.length}
            </span>
            <button
              onClick={() => nextItem && navigate(`/knowledge/${nextItem.uuid}`)}
              disabled={!nextItem}
              className="text-xs text-gray-500 hover:text-primary disabled:opacity-30 transition-colors"
            >
              {nextItem?.title || '没有下一页'} →
            </button>
          </div>
        </div>
      </ErrorBoundary>
    );
  }

  // --- Chapter Reading Mode (split by H2/H3 headings) ---
  if (readingMode === 'chapter' && kp) {
    const sections = splitContentByHeadings(kp.content);
    const section = sections[chapterSection] || { heading: kp.title, level: 1, content: kp.content };
    const prevSection = chapterSection > 0 ? sections[chapterSection - 1] : null;
    const nextSection = chapterSection < sections.length - 1 ? sections[chapterSection + 1] : null;

    return (
      <ErrorBoundary>
        <div className="h-full flex flex-col">
          <EditorToolbar
            title={kp.title}
            category={kp.category}
            wordCount={kp.word_count}
            isDirty={false}
            isSaving={false}
            onSave={() => {}}
            onDelete={() => {}}
            onTitleChange={(t) => titleMutation.mutate(t)}
            onCategoryChange={(c) => categoryMutation.mutate(c)}
          />
          <div className="flex-1 flex min-h-0">
            <div className="flex-1 min-w-0 overflow-y-auto">
              <div className="max-w-4xl mx-auto p-8">
                <div className="mb-4 pb-4 border-b border-border">
                  <h2 className="text-lg font-bold text-gray-800">
                    {section.level > 1 && (
                      <span className="text-primary">{'#'.repeat(section.level)} </span>
                    )}
                    {section.heading}
                  </h2>
                  <div className="text-xs text-gray-400 mt-1">
                    {kp.category} · {sections.length > 1 ? `第 ${chapterSection + 1}/${sections.length} 节` : ''}
                  </div>
                </div>
                <MarkdownRenderer content={section.content} />
              </div>
            </div>
            {outlineOpen && (
              <div className="w-60 flex-shrink-0 border-l border-border bg-surface overflow-hidden">
                <div className="h-full flex flex-col">
                  <div className="px-4 py-3 border-b border-border">
                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">本章目录</h3>
                  </div>
                  <div className="flex-1 overflow-y-auto py-2">
                    {sections.map((s, i) => (
                      <button
                        key={i}
                        onClick={() => setChapterSection(i)}
                        className={`w-full text-left px-4 py-1.5 text-sm transition-colors truncate
                          ${i === chapterSection ? 'text-primary bg-blue-50 border-l-2 border-primary' : 'text-gray-600 hover:bg-gray-100'}`}
                        style={{ paddingLeft: 16 + (s.level - 1) * 12 }}
                      >
                        <span className="text-primary text-xs mr-1.5 font-mono">{i + 1}</span>
                        {s.heading}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="h-10 flex items-center justify-between px-4 border-t border-border bg-surface flex-shrink-0">
            <button
              onClick={() => setChapterSection(Math.max(0, chapterSection - 1))}
              disabled={chapterSection === 0}
              className="text-xs text-gray-500 hover:text-primary disabled:opacity-30 transition-colors"
            >
              ← {prevSection?.heading || '已是最前'}
            </button>
            <span className="text-xs text-gray-400">
              {sections.length > 1 ? `${chapterSection + 1} / ${sections.length}` : kp.category}
            </span>
            <button
              onClick={() => setChapterSection(Math.min(sections.length - 1, chapterSection + 1))}
              disabled={chapterSection >= sections.length - 1}
              className="text-xs text-gray-500 hover:text-primary disabled:opacity-30 transition-colors"
            >
              {nextSection?.heading || '已是最后'} →
            </button>
          </div>
        </div>
      </ErrorBoundary>
    );
  }

  // --- Loading / Error states ---
  if (isLoading && !kp) {
    return (
      <div className="h-full flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  if (error || !kp) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">加载失败或知识点不存在</p>
          <button
            onClick={() => navigate('/')}
            className="text-primary hover:underline text-sm"
          >
            返回首页
          </button>
        </div>
      </div>
    );
  }

  // --- Single Page Mode (default) ---
  return (
    <ErrorBoundary>
      <div className="h-full flex flex-col">
        <EditorToolbar
          title={kp.title}
          category={kp.category}
          wordCount={kp.word_count}
          isDirty={isDirty}
          isSaving={saveMutation.isPending}
          onSave={() => localContent !== null && saveMutation.mutate(localContent)}
          onDelete={() => useUiStore.getState().showConfirm(
            '删除知识点',
            `确定要删除「${kp.title}」吗？此操作不可撤销。`,
            () => deleteMutation.mutate()
          )}
          onTitleChange={(t) => titleMutation.mutate(t)}
          onCategoryChange={(c) => categoryMutation.mutate(c)}
        />
        <div className="flex-1 flex min-h-0">
          <div className="flex-1 min-w-0 overflow-hidden">
            {editorMode === 'edit' ? (
              <MarkdownEditor
                key={uuid}
                value={localContent ?? kp.content}
                onChange={(val) => {
                  setLocalContent(val);
                  setDirty(true);
                }}
              />
            ) : (
              <div className="h-full overflow-y-auto p-8 max-w-4xl mx-auto">
                <MarkdownRenderer content={localContent ?? kp.content} />
              </div>
            )}
          </div>
          {outlineOpen && (
            <div className="w-60 flex-shrink-0 border-l border-border bg-surface overflow-hidden">
              <OutlinePanel items={outlineData?.items || []} />
            </div>
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
}

// Continuous reading section component
function ContinuousReadingSection({ item, isActive, onNavigate }: {
  item: { uuid: string; title: string; category: string; word_count: number };
  isActive: boolean;
  onNavigate: (uuid: string) => void;
}) {
  const { data: detail } = useKnowledgeDetail(isActive ? null : item.uuid);
  const kp = isActive ? undefined : detail;

  return (
    <div
      className={`cursor-pointer rounded-lg transition-colors ${isActive ? 'ring-2 ring-primary/20 bg-blue-50/30' : 'hover:bg-gray-50'}`}
      onClick={() => !isActive && onNavigate(item.uuid)}
    >
      <h2 className="text-lg font-semibold text-gray-800 mb-2">
        {item.title}
        <span className="text-xs text-gray-400 font-normal ml-2">{item.word_count} 字</span>
      </h2>
      {isActive && (
        <div className="mt-3">
          <MarkdownRenderer content={kp?.content || ''} />
        </div>
      )}
    </div>
  );
}

// Split content by H2/H3 headings for chapter reading mode
interface ContentSection {
  heading: string;
  level: number;
  content: string;
}

function splitContentByHeadings(md: string): ContentSection[] {
  const lines = md.split('\n');
  const sections: ContentSection[] = [];
  let currentSection: ContentSection | null = null;
  let preamble = '';
  let inPreamble = true;

  for (const line of lines) {
    const h2Match = line.match(/^##\s+(.+)/);
    const h3Match = line.match(/^###\s+(.+)/);
    const headingMatch = h2Match || h3Match;

    if (headingMatch) {
      const level = h2Match ? 2 : 3;
      const text = headingMatch[1].trim();

      // Save previous section
      if (currentSection) {
        sections.push(currentSection);
      } else if (preamble.trim() && inPreamble) {
        // Content before first sub-heading becomes its own section
        sections.push({ heading: '概述', level: 1, content: preamble.trim() });
        preamble = '';
      }
      inPreamble = false;

      currentSection = {
        heading: text,
        level,
        content: '## ' + text + '\n',
      };
    } else if (currentSection) {
      currentSection.content += line + '\n';
    } else if (inPreamble) {
      preamble += line + '\n';
    }
  }

  // Push last section
  if (currentSection) {
    sections.push(currentSection);
  }

  // If no sub-headings found, return the whole content as one section
  if (sections.length === 0) {
    sections.push({ heading: '', level: 1, content: md });
  }

  return sections;
}
