import { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { useUiStore } from '../../stores/uiStore';
import { useDebounce } from '../../hooks/useDebounce';

export function SearchBar() {
  const [value, setValue] = useState('');
  const setSearchQuery = useUiStore(s => s.setSearchQuery);
  const debounced = useDebounce(value, 250);

  useEffect(() => {
    setSearchQuery(debounced);
  }, [debounced, setSearchQuery]);

  return (
    <div className="relative">
      <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
      <input
        type="text"
        value={value}
        onChange={e => setValue(e.target.value)}
        placeholder="搜索知识点..."
        className="w-full pl-8 pr-8 py-1.5 text-sm bg-white border border-border rounded-md
                   focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary
                   placeholder-gray-400"
      />
      {value && (
        <button
          onClick={() => setValue('')}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}
