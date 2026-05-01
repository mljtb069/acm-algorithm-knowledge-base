import { useKnowledgeList } from '../../hooks/useKnowledgeList';
import { useSearch } from '../../hooks/useSearch';
import { useUiStore } from '../../stores/uiStore';
import { KnowledgeCard } from './KnowledgeCard';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { EmptyState } from '../common/EmptyState';

export function KnowledgeList() {
  const searchQuery = useUiStore(s => s.searchQuery);
  const categoryFilter = useUiStore(s => s.categoryFilter);

  const listQuery = useKnowledgeList({
    category: categoryFilter || undefined,
    sort: 'updated',
  });

  const searchData = useSearch(searchQuery);

  if (searchQuery && searchData.data) {
    if (searchData.data.items.length === 0) {
      return <EmptyState message={`未找到与 "${searchQuery}" 相关的结果`} />;
    }
    return (
      <div className="py-1">
        {searchData.data.items.map(item => (
          <KnowledgeCard
            key={item.uuid}
            uuid={item.uuid}
            title={item.title}
            category={item.category}
            tags={[]}
            updated_at={item.updated_at}
            snippet={item.snippet}
          />
        ))}
      </div>
    );
  }

  if (listQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoadingSpinner />
      </div>
    );
  }

  if (!listQuery.data || listQuery.data.items.length === 0) {
    return <EmptyState message="暂无知识点，点击「新建」创建第一个" />;
  }

  return (
    <div className="py-1">
      {listQuery.data.items.map(item => (
        <KnowledgeCard
          key={item.uuid}
          uuid={item.uuid}
          title={item.title}
          category={item.category}
          tags={item.tags}
          updated_at={item.updated_at}
        />
      ))}
    </div>
  );
}
