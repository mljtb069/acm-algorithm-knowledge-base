import { useQuery } from '@tanstack/react-query';
import { outlineApi } from '../services/api';

export function useOutline(uuid: string | null) {
  return useQuery({
    queryKey: ['outline', uuid],
    queryFn: () => outlineApi.getByUuid(uuid!).then(r => r.data!),
    enabled: !!uuid,
  });
}
