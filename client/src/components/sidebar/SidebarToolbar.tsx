import { useNavigate } from 'react-router-dom';
import { Plus, Download, Upload, Loader } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { knowledgeApi } from '../../services/api';
import { useUiStore } from '../../stores/uiStore';

export function SidebarToolbar() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const openDialog = useUiStore(s => s.openDialog);
  const showToast = useUiStore(s => s.showToast);

  const createMutation = useMutation({
    mutationFn: () => knowledgeApi.create({ title: '未命名知识点' }),
    onSuccess: (res) => {
      if (!res.data?.uuid) {
        showToast('创建失败：服务器返回数据异常');
        return;
      }
      queryClient.invalidateQueries({ queryKey: ['knowledge-list'] });
      navigate(`/knowledge/${res.data.uuid}`);
    },
    onError: (err: Error) => {
      showToast(`创建失败：${err.message}`);
    },
  });

  return (
    <div className="flex gap-1">
      <button
        onClick={() => createMutation.mutate()}
        disabled={createMutation.isPending}
        className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-medium
                   bg-primary text-white rounded-md hover:bg-blue-600 transition-colors
                   disabled:opacity-50"
      >
        {createMutation.isPending ? (
          <Loader size={14} className="animate-spin" />
        ) : (
          <Plus size={14} />
        )}
        {createMutation.isPending ? '创建中...' : '新建'}
      </button>
      <button
        onClick={() => openDialog('import')}
        className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-medium
                   border border-border text-gray-600 rounded-md hover:bg-gray-100 transition-colors"
      >
        <Download size={14} />
        导入
      </button>
      <button
        onClick={() => openDialog('backup')}
        className="flex items-center justify-center px-2 py-1.5 text-xs font-medium
                   border border-border text-gray-600 rounded-md hover:bg-gray-100 transition-colors"
        title="备份管理"
      >
        <Upload size={14} />
      </button>
    </div>
  );
}
