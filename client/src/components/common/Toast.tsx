import { useEffect } from 'react';
import { useUiStore } from '../../stores/uiStore';

export function Toast() {
  const message = useUiStore(s => s.toastMessage);
  const clearToast = useUiStore(s => s.clearToast);

  useEffect(() => {
    if (message) {
      const timer = setTimeout(clearToast, 2000);
      return () => clearTimeout(timer);
    }
  }, [message, clearToast]);

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999]">
      <div className="px-4 py-2 bg-gray-800 text-white text-sm rounded-lg shadow-lg animate-pulse-once">
        {message}
      </div>
    </div>
  );
}
