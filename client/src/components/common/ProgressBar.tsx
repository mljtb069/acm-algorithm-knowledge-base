import React from 'react';
import { CheckCircle2, AlertCircle, Loader } from 'lucide-react';

interface ProgressBarProps {
  progress: number;
  status: 'preparing' | 'in_progress' | 'completed' | 'failed';
  message: string;
  error?: string;
}

export function ProgressBar({ progress, status, message, error }: ProgressBarProps) {
  const isFailed = status === 'failed';
  const isCompleted = status === 'completed';

  const getStatusColor = () => {
    if (isFailed) return 'bg-red-500';
    if (isCompleted) return 'bg-green-500';
    return 'bg-blue-500';
  };

  const getStatusIcon = () => {
    if (isFailed) return <AlertCircle size={18} className="text-red-500" />;
    if (isCompleted) return <CheckCircle2 size={18} className="text-green-500" />;
    return <Loader size={18} className="text-blue-500 animate-spin" />;
  };

  return (
    <div className="w-full space-y-3">
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2 font-medium text-gray-700">
          {getStatusIcon()}
          <span>{message}</span>
        </div>
        <span className="font-semibold text-gray-600">{progress}%</span>
      </div>

      <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ease-out ${getStatusColor()}`}
          style={{ width: `${progress}%` }}
        />
      </div>

      {isFailed && error && (
        <div className="p-3 mt-2 text-sm text-red-700 bg-red-50 rounded-md border border-red-100">
          {error}
        </div>
      )}
    </div>
  );
}
