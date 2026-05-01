import { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { X, Link, FileText, Loader, Upload } from 'lucide-react';
import { useUiStore } from '../../stores/uiStore';
import { knowledgeApi } from '../../services/api';

const URL_REGEX = /^https?:\/\/.+/i;
const MAX_MARKDOWN_LENGTH = 10 * 1024 * 1024; // 10 MB
const MAX_URL_LENGTH = 2048;

export function ImportDialog() {
  const closeDialog = useUiStore(s => s.closeDialog);
  const showToast = useUiStore(s => s.showToast);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'url' | 'markdown' | 'file'>('markdown');
  const [url, setUrl] = useState('');
  const [markdown, setMarkdown] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileContent, setFileContent] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.md') && !file.name.endsWith('.markdown')) {
      showToast('请选择 .md 或 .markdown 文件');
      return;
    }

    if (file.size > MAX_MARKDOWN_LENGTH) {
      showToast(`文件大小不能超过 ${MAX_MARKDOWN_LENGTH / 1024 / 1024} MB`);
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setFileContent(reader.result as string);
    };
    reader.onerror = () => {
      showToast('文件读取失败，请重试');
    };
    reader.readAsText(file);
  };

  const importMutation = useMutation({
    mutationFn: (input: { url?: string; markdown?: string }) =>
      knowledgeApi.import(input),
    onSuccess: (res) => {
      if (!res.data?.uuid) {
        showToast('导入失败：服务器返回数据异常');
        return;
      }
      queryClient.invalidateQueries({ queryKey: ['knowledge-list'] });
      closeDialog();
      showToast('导入成功');
      navigate(`/knowledge/${res.data.uuid}`);
    },
    onError: (err: Error) => {
      showToast(`导入失败：${err.message}`);
    },
  });

  const handleImport = () => {
    if (tab === 'url') {
      const trimmedUrl = url.trim();
      if (!trimmedUrl) {
        showToast('请输入 URL');
        return;
      }
      if (!URL_REGEX.test(trimmedUrl)) {
        showToast('请输入有效的 URL（以 http:// 或 https:// 开头）');
        return;
      }
      if (trimmedUrl.length > MAX_URL_LENGTH) {
        showToast(`URL 长度不能超过 ${MAX_URL_LENGTH} 个字符`);
        return;
      }
      importMutation.mutate({ url: trimmedUrl });
    } else if (tab === 'file') {
      if (!fileContent) {
        showToast('请先选择文件');
        return;
      }
      importMutation.mutate({ markdown: fileContent });
    } else {
      const trimmedMd = markdown.trim();
      if (!trimmedMd) {
        showToast('请输入 Markdown 内容');
        return;
      }
      if (trimmedMd.length > MAX_MARKDOWN_LENGTH) {
        showToast(`内容大小不能超过 ${MAX_MARKDOWN_LENGTH / 1024 / 1024} MB`);
        return;
      }
      importMutation.mutate({ markdown: trimmedMd });
    }
  };

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="text-lg font-semibold text-gray-800">导入知识点</h2>
          <button onClick={closeDialog} className="p-1 rounded hover:bg-gray-100 text-gray-400">
            <X size={18} />
          </button>
        </div>

        <div className="flex border-b border-border px-6">
          <button
            onClick={() => setTab('markdown')}
            className={`flex items-center gap-2 px-4 py-2 text-sm border-b-2 transition-colors ${
              tab === 'markdown' ? 'border-primary text-primary font-medium' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <FileText size={14} />
            粘贴 Markdown
          </button>
          <button
            onClick={() => setTab('file')}
            className={`flex items-center gap-2 px-4 py-2 text-sm border-b-2 transition-colors ${
              tab === 'file' ? 'border-primary text-primary font-medium' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Upload size={14} />
            选择文件
          </button>
          <button
            onClick={() => setTab('url')}
            className={`flex items-center gap-2 px-4 py-2 text-sm border-b-2 transition-colors ${
              tab === 'url' ? 'border-primary text-primary font-medium' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Link size={14} />
            从 URL 导入
          </button>
        </div>

        <div className="flex-1 p-6 overflow-y-auto">
          {tab === 'url' ? (
            <div>
              <label className="block text-sm text-gray-600 mb-2">输入 OIwiki 或其他算法知识库页面 URL</label>
              <input
                type="url"
                value={url}
                onChange={e => setUrl(e.target.value)}
                placeholder="https://oi-wiki.org/dp/knapsack/"
                className="w-full px-3 py-2 border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <p className="text-xs text-gray-400 mt-2">
                支持 OIwiki、Wikipedia 等算法知识库网站。系统将自动提取正文内容并转换为 Markdown 格式。
              </p>
            </div>
          ) : tab === 'file' ? (
            <div>
              <label className="block text-sm text-gray-600 mb-2">选择 Markdown 文件</label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".md,.markdown"
                onChange={handleFileSelect}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex flex-col items-center justify-center gap-3 px-4 py-12
                           border-2 border-dashed border-gray-300 rounded-lg
                           hover:border-primary hover:bg-blue-50/50 transition-colors"
              >
                <Upload size={32} className="text-gray-400" />
                <div className="text-sm text-gray-500">
                  {selectedFile ? (
                    <span className="text-primary font-medium">{selectedFile.name}</span>
                  ) : (
                    '点击选择 .md 文件'
                  )}
                </div>
                {selectedFile && (
                  <span className="text-xs text-gray-400">
                    {(selectedFile.size / 1024).toFixed(1)} KB — 已读取 {fileContent.length} 个字符
                  </span>
                )}
              </button>
            </div>
          ) : (
            <div>
              <label className="block text-sm text-gray-600 mb-2">粘贴 Markdown 内容</label>
              <textarea
                value={markdown}
                onChange={e => setMarkdown(e.target.value)}
                placeholder="粘贴来自 OIwiki 或其他来源的 Markdown 内容。系统将自动识别标题结构和代码块。"
                className="w-full h-64 px-3 py-2 border border-border rounded-md text-sm font-mono
                           focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-y"
                spellCheck={false}
              />
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 px-6 py-4 border-t border-border">
          <button
            onClick={closeDialog}
            className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-md transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleImport}
            disabled={importMutation.isPending || (!url.trim() && !markdown.trim() && !fileContent)}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-primary text-white rounded-md
                       hover:bg-blue-600 disabled:opacity-50 transition-colors"
          >
            {importMutation.isPending ? (
              <>
                <Loader size={14} className="animate-spin" />
                导入中...
              </>
            ) : (
              '导入'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
