import { SearchBar } from '../sidebar/SearchBar';
import { KnowledgeList } from '../sidebar/KnowledgeList';
import { SidebarToolbar } from '../sidebar/SidebarToolbar';
import { CategoryFilter } from '../sidebar/CategoryFilter';

export function Sidebar() {
  return (
    <div className="h-full flex flex-col select-none">
      <div className="p-4 border-b border-border">
        <h1 className="text-base font-bold text-gray-800 mb-3">ACM 算法知识库</h1>
        <SidebarToolbar />
      </div>
      <div className="px-3 py-2 border-b border-border">
        <SearchBar />
      </div>
      <div className="px-3 py-2 border-b border-border">
        <CategoryFilter />
      </div>
      <div className="flex-1 overflow-y-auto">
        <KnowledgeList />
      </div>
    </div>
  );
}
