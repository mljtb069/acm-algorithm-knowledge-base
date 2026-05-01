import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Trash2, ArrowRight, CheckSquare, Square, Loader } from 'lucide-react';
import { useUiStore } from '../../stores/uiStore';
import { categoriesApi } from '../../services/api';

export function CategoryKnowledgeManager() {
  const closeDialog = useUiStore(s => s.closeDialog);
  const showToast = useUiStore(s => s.showToast);
  const manageCategory = useUiStore(s => s.manageCategory);
  const queryClient = useQueryClient();

  const [selectedUuids, setSelectedUuids] = useState<Set<string>>(new Set());
  const [transferTarget, setTransferTarget] = useState('');

  const { data: knowledgePoints, isLoading } = useQuery({
    queryKey: ['category-knowledge', manageCategory],
    queryFn: () => categoriesApi.getKnowledge(manageCategory!).then(r => r.data!),
    enabled: !!manageCategory,
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.list().then(r => r.data!),
  });

  const categories = categoriesData || [];

  const availableTargets = useMemo(
    () => categories.filter(c => c.name !== manageCategory),
    [categories, manageCategory]
  );

  const toggleSelect = (uuid: string) => {
    setSelectedUuids(prev => {
      const next = new Set(prev);
      if (next.has(uuid)) {
        next.delete(uuid);
      } else {
        next.add(uuid);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (!knowledgePoints) return;
    if (selectedUuids.size === knowledgePoints.length) {
      setSelectedUuids(new Set());
    } else {
      setSelectedUuids(new Set(knowledgePoints.map(kp => kp.uuid)));
    }
  };

  const deleteSelectedMutation = useMutation({
    mutationFn: () =>
      categoriesApi.deleteKnowledgePoints(manageCategory!, Array.from(selectedUuids)),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['category-knowledge', manageCategory] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge-list'] });
      setSelectedUuids(new Set());
      showToast(`已删除 ${res.data?.deleted || 0} 个知识点`);
    },
    onError: (err: Error) => showToast(`删除失败: ${err.message}`),
  });

  const deleteAllMutation = useMutation({
    mutationFn: () =>
      categoriesApi.deleteKnowledgePoints(manageCategory!, undefined, true),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['category-knowledge', manageCategory] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge-list'] });
      setSelectedUuids(new Set());
      showToast(`已清空分类「${manageCategory}」，共删除 ${res.data?.deleted || 0} 个知识点`);
    },
    onError: (err: Error) => showToast(`清空失败: ${err.message}`),
  });

  const transferSelectedMutation = useMutation({
    mutationFn: () =>
      categoriesApi.transferKp(manageCategory!, transferTarget, Array.from(selectedUuids)),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['category-knowledge', manageCategory] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge-list'] });
      setSelectedUuids(new Set());
      setTransferTarget('');
      showToast(`已转移 ${res.data?.transferred || 0} 个知识点到「${transferTarget}」`);
    },
    onError: (err: Error) => showToast(`转移失败: ${err.message}`),
  });

  const transferAllMutation = useMutation({
    mutationFn: () =>
      categoriesApi.transferKp(manageCategory!, transferTarget, undefined, true),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['category-knowledge', manageCategory] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge-list'] });
      setSelectedUuids(new Set());
      setTransferTarget('');
      showToast(`已转移全部 ${res.data?.transferred || 0} 个知识点到「${transferTarget}」`);
    },
    onError: (err: Error) => showToast(`转移失败: ${err.message}`),
  });

  const handleDeleteSelected = () => {
    if (selectedUuids.size === 0) return;
    if (window.confirm(`确定删除选中的 ${selectedUuids.size} 个知识点？此操作不可恢复。`)) {
      deleteSelectedMutation.mutate();
    }
  };

  const handleDeleteAll = () => {
    if (!knowledgePoints || knowledgePoints.length === 0) return;
    if (window.confirm(`确定一键清空分类「${manageCategory}」中的全部 ${knowledgePoints.length} 个知识点？此操作不可恢复。`)) {
      deleteAllMutation.mutate();
    }
  };

  const handleTransferSelected = () => {
    if (selectedUuids.size === 0 || !transferTarget) return;
    if (window.confirm(`确定将选中的 ${selectedUuids.size} 个知识点转移到「${transferTarget}」？`)) {
      transferSelectedMutation.mutate();
    }
  };

  const handleTransferAll = () => {
    if (!knowledgePoints || knowledgePoints.length === 0 || !transferTarget) return;
    if (window.confirm(`确定将分类「${manageCategory}」中的全部 ${knowledgePoints.length} 个知识点转移到「${transferTarget}」？`)) {
      transferAllMutation.mutate();
    }
  };

  const allSelected = knowledgePoints && knowledgePoints.length > 0 && selectedUuids.size === knowledgePoints.length;
  const hasSelection = selectedUuids.size > 0;

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-gray-800">
            管理知识点 - {manageCategory}
          </h2>
          <button onClick={closeDialog} className="p-1 rounded hover:bg-gray-100 text-gray-400">
            <X size={18} />
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-6 py-3 border-b border-border space-y-2">
          {/* Select and delete row */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={toggleSelectAll}
              disabled={!knowledgePoints || knowledgePoints.length === 0}
              className="flex items-center gap-1 px-2.5 py-1 text-xs text-gray-600 border border-border rounded hover:bg-gray-50 disabled:opacity-40 transition-colors"
            >
              {allSelected ? <CheckSquare size={14} /> : <Square size={14} />}
              {allSelected ? '取消全选' : '全选'}
              {knowledgePoints ? ` (${knowledgePoints.length})` : ''}
            </button>

            <button
              onClick={handleDeleteSelected}
              disabled={!hasSelection || deleteSelectedMutation.isPending}
              className="flex items-center gap-1 px-2.5 py-1 text-xs text-red-600 border border-red-200 rounded hover:bg-red-50 disabled:opacity-40 transition-colors"
            >
              {deleteSelectedMutation.isPending ? (
                <Loader size={12} className="animate-spin" />
              ) : (
                <Trash2 size={12} />
              )}
              删除选中{hasSelection ? ` (${selectedUuids.size})` : ''}
            </button>

            {manageCategory !== 'Uncategorized' && (
              <button
                onClick={handleDeleteAll}
                disabled={!knowledgePoints || knowledgePoints.length === 0 || deleteAllMutation.isPending}
                className="flex items-center gap-1 px-2.5 py-1 text-xs text-red-700 border border-red-300 bg-red-50 rounded hover:bg-red-100 disabled:opacity-40 transition-colors"
              >
                {deleteAllMutation.isPending ? (
                  <Loader size={12} className="animate-spin" />
                ) : (
                  <Trash2 size={12} />
                )}
                一键清空分类
              </button>
            )}
          </div>

          {/* Transfer row */}
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={transferTarget}
              onChange={e => setTransferTarget(e.target.value)}
              className="px-2.5 py-1 text-xs border border-border rounded focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">选择目标分类...</option>
              {availableTargets.map(cat => (
                <option key={cat.name} value={cat.name}>
                  {cat.name} ({cat.count})
                </option>
              ))}
            </select>

            <button
              onClick={handleTransferSelected}
              disabled={!hasSelection || !transferTarget || transferSelectedMutation.isPending}
              className="flex items-center gap-1 px-2.5 py-1 text-xs text-primary border border-primary/30 rounded hover:bg-blue-50 disabled:opacity-40 transition-colors"
            >
              {transferSelectedMutation.isPending ? (
                <Loader size={12} className="animate-spin" />
              ) : (
                <ArrowRight size={12} />
              )}
              转移选中{hasSelection ? ` (${selectedUuids.size})` : ''}
            </button>

            <button
              onClick={handleTransferAll}
              disabled={!knowledgePoints || knowledgePoints.length === 0 || !transferTarget || transferAllMutation.isPending}
              className="flex items-center gap-1 px-2.5 py-1 text-xs text-blue-700 border border-blue-300 bg-blue-50 rounded hover:bg-blue-100 disabled:opacity-40 transition-colors"
            >
              {transferAllMutation.isPending ? (
                <Loader size={12} className="animate-spin" />
              ) : (
                <ArrowRight size={12} />
              )}
              一键转移全部{knowledgePoints ? ` (${knowledgePoints.length})` : ''}
            </button>
          </div>
        </div>

        {/* Knowledge point list */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader size={20} className="animate-spin text-gray-400" />
            </div>
          ) : !knowledgePoints || knowledgePoints.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-400">
              此分类中没有知识点
            </div>
          ) : (
            knowledgePoints.map(kp => (
              <div
                key={kp.uuid}
                className="flex items-center gap-3 px-6 py-2.5 border-b border-gray-50 hover:bg-gray-50 transition-colors cursor-pointer"
                onClick={() => toggleSelect(kp.uuid)}
              >
                <div className="flex-shrink-0">
                  {selectedUuids.has(kp.uuid) ? (
                    <CheckSquare size={16} className="text-primary" />
                  ) : (
                    <Square size={16} className="text-gray-300" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-gray-700 truncate">{kp.title}</div>
                  <div className="text-xs text-gray-400">
                    {kp.word_count} 字 · {new Date(kp.updated_at).toLocaleDateString('zh-CN')}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
