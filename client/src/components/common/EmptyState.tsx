interface EmptyStateProps {
  message: string;
}

export function EmptyState({ message }: EmptyStateProps) {
  return (
    <div className="flex items-center justify-center py-12 px-4">
      <p className="text-sm text-gray-400 text-center">{message}</p>
    </div>
  );
}
