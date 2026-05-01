import { useQuery } from '@tanstack/react-query';
import { statsApi } from '../../services/api';
import { useUiStore } from '../../stores/uiStore';
import { ACM_CATEGORIES } from 'shared/constants';
import { ChevronDown, BookDown } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

export function CategoryFilter() {
  const { data } = useQuery({
    queryKey: ['stats'],
    queryFn: () => statsApi.get().then(r => r.data!),
  });

  const categoryFilter = useUiStore(s => s.categoryFilter);
  const setCategoryFilter = useUiStore(s => s.setCategoryFilter);
  const openDialog = useUiStore(s => s.openDialog);
  const openCategoryExport = useUiStore(s => s.openCategoryExport);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const cats = data?.categoryDistribution?.map(d => d.category) || ACM_CATEGORIES;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-2 py-1.5 text-sm text-gray-600
                   hover:bg-gray-100 rounded transition-colors"
      >
        <span>{categoryFilter || '全部分类'}</span>
        <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-border rounded-md shadow-lg z-50 max-h-48 overflow-y-auto">
          <button
            onClick={() => { setCategoryFilter(''); setOpen(false); }}
            className={`w-full text-left px-3 py-1.5 text-sm hover:bg-gray-50 ${!categoryFilter ? 'text-primary font-medium' : 'text-gray-600'}`}
          >
            全部分类
          </button>
          {cats.map(cat => (
            <button
              key={cat}
              onClick={() => { setCategoryFilter(cat); setOpen(false); }}
              className={`w-full text-left px-3 py-1.5 text-sm hover:bg-gray-50 ${categoryFilter === cat ? 'text-primary font-medium' : 'text-gray-600'}`}
            >
              {cat}
            </button>
          ))}
          <div className="border-t border-border mt-1 pt-1">
            {categoryFilter && categoryFilter !== 'Uncategorized' && (
              <button
                onClick={() => { setOpen(false); openCategoryExport(categoryFilter); }}
                className="w-full text-left px-3 py-1.5 text-xs text-primary hover:bg-blue-50 transition-colors flex items-center gap-1.5"
              >
                <BookDown size={12} />
                导出「{categoryFilter}」分类合集...
              </button>
            )}
            <button
              onClick={() => { setOpen(false); openDialog('categoryManager'); }}
              className="w-full text-left px-3 py-1.5 text-xs text-gray-400 hover:text-primary hover:bg-gray-50 transition-colors"
            >
              管理分类...
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
