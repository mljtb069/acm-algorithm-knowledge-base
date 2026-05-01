import { X, AlertTriangle } from 'lucide-react';
import { useUiStore } from '../../stores/uiStore';

export function ConfirmDialog() {
  const confirmState = useUiStore(s => s.confirmState);
  const clearConfirm = useUiStore(s => s.clearConfirm);
  const closeDialog = useUiStore(s => s.closeDialog);

  if (!confirmState) return null;

  const handleConfirm = () => {
    confirmState.onConfirm();
    clearConfirm();
    closeDialog();
  };

  const handleCancel = () => {
    clearConfirm();
    closeDialog();
  };

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-sm">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} className="text-orange-500" />
            <h2 className="text-lg font-semibold text-gray-800">{confirmState.title}</h2>
          </div>
          <button onClick={handleCancel} className="p-1 rounded hover:bg-gray-100 text-gray-400">
            <X size={18} />
          </button>
        </div>

        <div className="px-6 py-4">
          <p className="text-sm text-gray-600">{confirmState.message}</p>
        </div>

        <div className="flex justify-end gap-2 px-6 py-4 border-t border-border">
          <button
            onClick={handleCancel}
            className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-md transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleConfirm}
            className="px-4 py-2 text-sm bg-red-500 text-white rounded-md hover:bg-red-600 transition-colors"
          >
            确认
          </button>
        </div>
      </div>
    </div>
  );
}
