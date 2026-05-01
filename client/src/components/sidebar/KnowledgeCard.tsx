import { useNavigate, useParams } from 'react-router-dom';
import { FileText } from 'lucide-react';

interface KnowledgeCardProps {
  uuid: string;
  title: string;
  category: string;
  tags: string[];
  updated_at: string;
  snippet?: string;
}

export function KnowledgeCard({ uuid, title, category, tags, updated_at, snippet }: KnowledgeCardProps) {
  const navigate = useNavigate();
  const { uuid: currentUuid } = useParams();
  const isActive = currentUuid === uuid;

  const date = new Date(updated_at);
  const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

  return (
    <button
      onClick={() => navigate(`/knowledge/${uuid}`)}
      className={`w-full text-left px-3 py-2.5 transition-colors border-b border-gray-100 last:border-b-0
        ${isActive ? 'bg-blue-50 border-l-2 border-l-primary' : 'hover:bg-gray-50'}`}
    >
      <div className="flex items-start gap-2">
        <FileText size={14} className={`mt-0.5 flex-shrink-0 ${isActive ? 'text-primary' : 'text-gray-400'}`} />
        <div className="min-w-0 flex-1">
          <div className={`text-sm font-medium truncate ${isActive ? 'text-primary' : 'text-gray-800'}`}>
            {title}
          </div>
          {snippet && (
            <div
              className="text-xs text-gray-500 mt-0.5 line-clamp-2"
              dangerouslySetInnerHTML={{ __html: snippet }}
            />
          )}
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs text-gray-400">{category}</span>
            <span className="text-xs text-gray-300">{dateStr}</span>
          </div>
        </div>
      </div>
    </button>
  );
}
