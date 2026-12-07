import {useQuery} from '@tanstack/react-query';
import {supportApi} from './supportApi';

export const supportKeys = {
  contacts: ['support', 'contacts'] as const,
};

export function useSupportContacts({isEnabled = true} = {}) {
  return useQuery({
    queryKey: supportKeys.contacts,
    queryFn: supportApi.listContacts,
    enabled: isEnabled,
  });
}
