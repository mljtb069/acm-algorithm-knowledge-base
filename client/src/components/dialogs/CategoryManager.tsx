import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Plus, Pencil, Trash2, Check, ChevronRight, FolderOpen } from 'lucide-react';
import { useUiStore } from '../../stores/uiStore';
import { categoriesApi } from '../../services/api';

export function CategoryManager() {
  const closeDialog = useUiStore(s => s.closeDialog);
  const showToast = useUiStore(s => s.showToast);
  const openDialog = useUiStore(s => s.openDialog);
  const setManageCategory = useUiStore(s => s.setManageCategory);
  const queryClient = useQueryClient();
  const [newCat, setNewCat] = useState('');
  const [editingName, setEditingName] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const { data: categories, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list().then(r => r.data!),
  });

  const createMutation = useMutation({
    mutationFn: (name: string) => categoriesApi.create(name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      setNewCat('');
      showToast('分类已创建');
    },
    onError: (err: Error) => showToast(`创建失败: ${err.message}`),
  });

  const renameMutation = useMutation({
    mutationFn: ({ oldName, newName }: { oldName: string; newName: string }) =>
      categoriesApi.rename(oldName, newName),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge-list'] });
      setEditingName(null);
      showToast('分类已重命名');
    },
    onError: (err: Error) => showToast(`重命名失败: ${err.message}`),
  });

  const deleteMutation = useMutation({
    mutationFn: (name: string) => categoriesApi.delete(name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge-list'] });
      showToast('分类已删除，知识点移入默认分类');
    },
    onError: (err: Error) => showToast(`删除失败: ${err.message}`),
  });

  const addCategory = () => {
    const name = newCat.trim();
    if (!name) return;
    createMutation.mutate(name);
  };

  const startRename = (name: string) => {
    setEditingName(name);
    setEditValue(name);
  };

  const commitRename = () => {
    if (editingName && editValue.trim() && editValue.trim() !== editingName) {
      renameMutation.mutate({ oldName: editingName, newName: editValue.trim() });
    } else {
      setEditingName(null);
    }
  };

  const handleDelete = (name: string) => {
    if (window.confirm(`删除分类「${name}」？其中所有知识点将移入「Uncategorized」。`)) {
      deleteMutation.mutate(name);
    }
  };

  const openKnowledgeManager = (categoryName: string) => {
    setManageCategory(categoryName);
    openDialog('categoryKnowledgeManager');
  };

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[70vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-gray-800">管理分类</h2>
          <button onClick={closeDialog} className="p-1 rounded hover:bg-gray-100 text-gray-400">
            <X size={18} />
          </button>
        </div>

        {/* New category input */}
        <div className="px-6 py-3 border-b border-border">
          <div className="flex gap-2">
            <input
              value={newCat}
              onChange={e => setNewCat(e.target.value)}
              placeholder="输入新分类名称..."
              className="flex-1 px-3 py-1.5 text-sm border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              onKeyDown={e => e.key === 'Enter' && addCategory()}
            />
            <button
              onClick={addCategory}
              disabled={!newCat.trim() || createMutation.isPending}
              className="flex items-center gap-1 px-3 py-1.5 text-xs bg-primary text-white rounded-md hover:bg-blue-600 disabled:opacity-50 transition-colors"
            >
              <Plus size={14} />
              {createMutation.isPending ? '创建中...' : '新建'}
            </button>
          </div>
        </div>

        {/* Category list */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-sm text-gray-400">加载中...</div>
          ) : !categories || categories.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-400">暂无分类</div>
          ) : (
            categories.map(cat => (
              <div key={cat.name} className="flex items-center justify-between px-6 py-3 border-b border-gray-50 hover:bg-gray-50 transition-colors">
                {editingName === cat.name ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      value={editValue}
                      onChange={e => setEditValue(e.target.value)}
                      onBlur={commitRename}
                      onKeyDown={e => {
                        if (e.key === 'Enter') commitRename();
                        if (e.key === 'Escape') setEditingName(null);
                      }}
                      className="flex-1 px-2 py-0.5 text-sm border border-primary rounded focus:outline-none focus:ring-2 focus:ring-primary/20"
                      autoFocus
                    />
                    <button onClick={commitRename} className="p-0.5 text-green-500 hover:bg-green-50 rounded">
                      <Check size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <ChevronRight size={14} className="text-gray-300 flex-shrink-0" />
                      <span className="text-sm text-gray-700 truncate">{cat.name}</span>
                      <span className="text-xs text-gray-400 flex-shrink-0">({cat.count})</span>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        onClick={() => openKnowledgeManager(cat.name)}
                        className="p-1 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-500 transition-colors"
                        title="管理分类中的知识点"
                      >
                        <FolderOpen size={14} />
                      </button>
                      <button
                        onClick={() => startRename(cat.name)}
                        className="p-1 rounded hover:bg-gray-200 text-gray-400 hover:text-primary transition-colors"
                        title="重命名"
                      >
                        <Pencil size={14} />
                      </button>
                      {cat.name !== 'Uncategorized' && (
                        <button
                          onClick={() => handleDelete(cat.name)}
                          className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                          title="删除"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
