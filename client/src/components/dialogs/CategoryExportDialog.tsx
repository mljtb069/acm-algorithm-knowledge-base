import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { X, FileText, Loader, BookOpen, Printer } from 'lucide-react';
import { useUiStore } from '../../stores/uiStore';
import { exportApi, knowledgeApi } from '../../services/api';
import { ProgressBar } from '../common/ProgressBar';

function openQuickPrint(html: string) {
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(html);
  w.document.close();
  w.onload = () => w.print();
}

export function CategoryExportDialog() {
  const closeDialog = useUiStore(s => s.closeDialog);
  const showToast = useUiStore(s => s.showToast);
  const categoryExportState = useUiStore(s => s.categoryExportState);

  const [quickLoading, setQuickLoading] = useState(false);
  const [serverLoading, setServerLoading] = useState(false);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [progressState, setProgressState] = useState<{
    progress: number;
    status: 'preparing' | 'in_progress' | 'completed' | 'failed';
    message: string;
    error?: string;
  } | null>(null);

  const category = categoryExportState?.category || '';

  const { data: listData } = useQuery({
    queryKey: ['knowledge-list', { category, limit: 1000 }],
    queryFn: () => knowledgeApi.list({ category, limit: 1000, sort: 'title' }),
    enabled: !!category,
  });

  const kpCount = listData?.data?.total ?? 0;

  const handleQuickPrint = async () => {
    if (!category) return;
    setQuickLoading(true);
    try {
      const res = await exportApi.printCategoryHtml(category);
      openQuickPrint(res.data!.html);
      showToast('已打开打印对话框');
    } catch (err: any) {
      showToast(`打印失败: ${err.message}`);
    } finally {
      setQuickLoading(false);
    }
  };

  const handleServerExport = async () => {
    if (!category) return;
    setServerLoading(true);
    setProgressState(null);
    setTaskId(null);
    try {
      const res = await exportApi.category(category);
      setTaskId(res.taskId);
    } catch (err: any) {
      showToast(`导出请求失败: ${err.message}`);
      setServerLoading(false);
    }
  };

  useEffect(() => {
    if (!taskId) return;

    const eventSource = new EventSource(`/api/export/progress/${taskId}`);

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        setProgressState({
          progress: data.progress,
          status: data.status,
          message: data.message,
          error: data.error,
        });

        if (data.status === 'completed') {
          eventSource.close();
          setServerLoading(false);
          const url = exportApi.getDownloadUrl(taskId);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${category}—分类合集.pdf`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          showToast('分类 PDF 已生成并开始下载');
        } else if (data.status === 'failed') {
          eventSource.close();
          setServerLoading(false);
        }
      } catch (err) {
        console.error('Failed to parse SSE message', err);
      }
    };

    eventSource.onerror = () => {
      eventSource.close();
      setServerLoading(false);
      setProgressState(prev => ({
        progress: prev?.progress || 0,
        status: 'failed',
        message: '进度获取中断',
        error: '与服务器的连接意外断开',
      }));
    };

    return () => {
      eventSource.close();
    };
  }, [taskId, category, showToast]);

  const loading = quickLoading || serverLoading;

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-gray-800">导出分类合集</h2>
          <button onClick={closeDialog} className="p-1 rounded hover:bg-gray-100 text-gray-400">
            <X size={18} />
          </button>
        </div>

        <div className="p-6">
          <div className="flex items-center gap-3 mb-4 p-4 bg-blue-50 rounded-lg">
            <BookOpen size={24} className="text-primary" />
            <div>
              <p className="font-medium text-gray-800">{category || '...'}</p>
              <p className="text-sm text-gray-500">
                {kpCount > 0 ? `共 ${kpCount} 篇知识点` : '加载中...'}
              </p>
            </div>
          </div>

          <p className="text-sm text-gray-500 mb-4">
            将该分类下所有知识点导出为一本完整的 PDF 合集。导出内容包含：
          </p>
          <ul className="text-sm text-gray-500 mb-5 space-y-1 pl-5 list-disc">
            <li>封面页（分类名称、知识点数量）</li>
            <li>书本式目录（知识点列表 + 页码索引）</li>
            <li>每个知识点的完整内容</li>
          </ul>

          {progressState ? (
            <div className="mb-4">
              <ProgressBar
                progress={progressState.progress}
                status={progressState.status}
                message={progressState.message}
                error={progressState.error}
              />
            </div>
          ) : null}

          <div className="space-y-3">
            <button
              onClick={handleQuickPrint}
              disabled={loading || kpCount === 0}
              className="w-full flex items-center justify-center gap-3 p-3 bg-green-500 text-white rounded-lg
                         hover:bg-green-600 disabled:opacity-60 transition-colors"
            >
              {quickLoading ? (
                <><Loader size={20} className="animate-spin" /><span className="font-medium">正在准备...</span></>
              ) : (
                <><Printer size={20} /><span className="font-medium">快速打印</span></>
              )}
            </button>

            <button
              onClick={handleServerExport}
              disabled={loading || kpCount === 0}
              className="w-full flex items-center justify-center gap-3 p-3 bg-primary text-white rounded-lg
                         hover:bg-blue-600 disabled:opacity-60 transition-colors"
            >
              {serverLoading && !progressState ? (
                <><Loader size={20} className="animate-spin" /><span className="font-medium">正在请求...</span></>
              ) : (
                <><FileText size={20} /><span className="font-medium">服务器导出PDF</span></>
              )}
            </button>
          </div>

          <p className="text-xs text-gray-400 mt-4 text-center">
            快速打印：浏览器直接打印，秒级完成<br/>
            服务器导出：异步生成，含自动页码
          </p>
        </div>
      </div>
    </div>
  );
}
