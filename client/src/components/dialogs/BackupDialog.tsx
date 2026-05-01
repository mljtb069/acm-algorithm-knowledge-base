import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Download, RotateCcw, Trash2, Shield, Loader } from 'lucide-react';
import { useUiStore } from '../../stores/uiStore';
import { backupApi } from '../../services/api';

export function BackupDialog() {
  const closeDialog = useUiStore(s => s.closeDialog);
  const showToast = useUiStore(s => s.showToast);
  const queryClient = useQueryClient();

  const { data: backups, isLoading } = useQuery({
    queryKey: ['backups'],
    queryFn: () => backupApi.list().then(r => r.data!),
  });

  const createMutation = useMutation({
    mutationFn: () => backupApi.create(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backups'] });
      showToast('备份已创建');
    },
    onError: (err: Error) => showToast(`备份失败: ${err.message}`),
  });

  const restoreMutation = useMutation({
    mutationFn: (id: number) => backupApi.restore(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backups'] });
      queryClient.invalidateQueries({ queryKey: ['knowledge-list'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      showToast('恢复成功');
    },
    onError: (err: Error) => showToast(`恢复失败: ${err.message}`),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => backupApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backups'] });
      showToast('备份已删除');
    },
  });

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-gray-800">备份管理</h2>
          <button onClick={closeDialog} className="p-1 rounded hover:bg-gray-100 text-gray-400">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 border-b border-border">
          <button
            onClick={() => createMutation.mutate()}
            disabled={createMutation.isPending}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-primary text-white rounded-md
                       hover:bg-blue-600 disabled:opacity-50 transition-colors"
          >
            <Shield size={14} />
            {createMutation.isPending ? '创建中...' : '立即备份'}
          </button>
          <p className="text-xs text-gray-400 mt-2">
            备份包含所有知识点、标签和大纲数据，保存为 JSON 格式存储在本地。
          </p>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader size={20} className="animate-spin text-gray-400" />
            </div>
          ) : !backups || backups.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-400">暂无备份</div>
          ) : (
            backups.map(backup => (
              <div key={backup.id} className="flex items-center justify-between px-6 py-3 border-b border-gray-50">
                <div>
                  <div className="text-sm font-medium text-gray-700">{backup.filename}</div>
                  <div className="text-xs text-gray-400">
                    {backup.entry_count} 条记录 · {new Date(backup.created_at).toLocaleString('zh-CN')}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <a
                    href={backupApi.getDownloadUrl(backup.id)}
                    download
                    className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-primary"
                    title="下载"
                  >
                    <Download size={14} />
                  </a>
                  <button
                    onClick={() => restoreMutation.mutate(backup.id)}
                    className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-green-500"
                    title="恢复"
                  >
                    <RotateCcw size={14} />
                  </button>
                  <button
                    onClick={() => deleteMutation.mutate(backup.id)}
                    className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-red-500"
                    title="删除"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
