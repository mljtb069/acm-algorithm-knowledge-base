import { useQuery } from '@tanstack/react-query';
import { knowledgeApi } from '../services/api';
import type { KnowledgeListQuery } from 'shared/types';

export function useKnowledgeList(query: KnowledgeListQuery = {}) {
  return useQuery({
    queryKey: ['knowledge-list', query],
    queryFn: () => knowledgeApi.list(query).then(r => r.data!),
  });
}
