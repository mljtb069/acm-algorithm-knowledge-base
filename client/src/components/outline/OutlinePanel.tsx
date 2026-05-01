import { OutlineItem } from './OutlineItem';
import type { OutlineItem as OutlineItemType } from 'shared/types';

interface OutlinePanelProps {
  items: OutlineItemType[];
}

export function OutlinePanel({ items }: OutlinePanelProps) {
  return (
    <div className="h-full flex flex-col">
      <div className="px-4 py-3 border-b border-border flex-shrink-0">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">目录大纲</h3>
      </div>
      <div className="flex-1 overflow-y-auto py-2">
        {items.length === 0 ? (
          <p className="px-4 text-xs text-gray-400">暂无标题</p>
        ) : (
          items.map(item => (
            <OutlineItem key={item.id} item={item} />
          ))
        )}
      </div>
    </div>
  );
}
