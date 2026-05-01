import { useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { X, FileText, Loader, Printer } from 'lucide-react';
import { useUiStore } from '../../stores/uiStore';
import { exportApi } from '../../services/api';
import { ProgressBar } from '../common/ProgressBar';

function openQuickPrint(html: string) {
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(html);
  w.document.close();
  w.onload = () => w.print();
}

export function ExportDialog() {
  const closeDialog = useUiStore(s => s.closeDialog);
  const showToast = useUiStore(s => s.showToast);
  const location = useLocation();

  // ExportDialog is rendered outside <Routes>, so useParams() doesn't work.
  // Extract uuid from the current URL path instead (dialog only opens on knowledge pages).
  const match = location.pathname.match(/^\/knowledge\/([^/]+)/);
  const uuid = match ? match[1] : null;

  const [quickLoading, setQuickLoading] = useState(false);
  const [serverLoading, setServerLoading] = useState(false);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [progressState, setProgressState] = useState<{
    progress: number;
    status: 'preparing' | 'in_progress' | 'completed' | 'failed';
    message: string;
    error?: string;
  } | null>(null);

  const handleQuickPrint = async () => {
    if (!uuid) return;
    setQuickLoading(true);
    try {
      const res = await exportApi.printHtml(uuid);
      openQuickPrint(res.data!.html);
      showToast('已打开打印对话框');
    } catch (err: any) {
      showToast(`打印失败: ${err.message}`);
    } finally {
      setQuickLoading(false);
    }
  };

  const handleServerExport = async () => {
    if (!uuid) return;
    setServerLoading(true);
    setProgressState(null);
    setTaskId(null);
    try {
      const res = await exportApi.pdf(uuid);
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
          a.download = `export-${Date.now()}.pdf`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          showToast('PDF 已生成并开始下载');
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
  }, [taskId, showToast]);

  const loading = quickLoading || serverLoading;

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-gray-800">导出 PDF</h2>
          <button onClick={closeDialog} className="p-1 rounded hover:bg-gray-100 text-gray-400">
            <X size={18} />
          </button>
        </div>

        <div className="p-6">
          <p className="text-sm text-gray-500 mb-5">
            将当前知识点导出为 A4 排版的 PDF 文件，包含目录大纲、代码块高亮和页码。
          </p>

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
              disabled={loading}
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
              disabled={loading}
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
            服务器导出：异步生成，支持大量内容
          </p>
        </div>
      </div>
    </div>
  );
}
