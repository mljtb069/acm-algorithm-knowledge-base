import { useQuery } from '@tanstack/react-query';
import { knowledgeApi } from '../services/api';

export function useKnowledgeDetail(uuid: string | null) {
  return useQuery({
    queryKey: ['knowledge', uuid],
    queryFn: () => knowledgeApi.getByUuid(uuid!).then(r => r.data!),
    enabled: !!uuid,
  });
}
