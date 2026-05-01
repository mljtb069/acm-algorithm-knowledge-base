import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { useKnowledgeStore } from '../../stores/knowledgeStore';

export function AppLayout() {
  const sidebarOpen = useKnowledgeStore(s => s.sidebarOpen);
  const outlineOpen = useKnowledgeStore(s => s.outlineOpen);
  const sidebarWidth = useKnowledgeStore(s => s.sidebarWidth);
  const outlineWidth = useKnowledgeStore(s => s.outlineWidth);

  return (
    <div className="h-full flex bg-white">
      {sidebarOpen && (
        <div style={{ width: sidebarWidth }} className="flex-shrink-0 border-r border-border bg-surface">
          <Sidebar />
        </div>
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        <Outlet />
      </div>
    </div>
  );
}
