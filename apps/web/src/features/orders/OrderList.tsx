import { useSearchParams } from 'react-router';

/** The orders filter, kept in the URL (?filter=to-pay) so links and the back button keep it. */
export function useOrderFilter() {
  const [params, setParams] = useSearchParams();
  const id = params.get('filter') ?? 'all';
  return { id, set: (f: string) => setParams(f === 'all' ? {} : { filter: f }, { replace: true }), qs: id === 'all' ? '' : `?filter=${id}` };
}
