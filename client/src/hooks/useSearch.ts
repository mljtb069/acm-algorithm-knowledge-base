import { useQuery } from '@tanstack/react-query';
import { searchApi } from '../services/api';

export function useSearch(q: string, limit = 20) {
  return useQuery({
    queryKey: ['search', q, limit],
    queryFn: () => searchApi.search(q, limit).then(r => r.data!),
    enabled: q.length > 0,
  });
}
