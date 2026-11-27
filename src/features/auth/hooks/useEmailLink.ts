import {useMemo} from 'react';
import {useSearchParams} from 'react-router';
import type {EmailLink} from '../model/types';

/** `uid` + `token` from an emailed link's query string; null when either is missing. */
export function useEmailLink(): EmailLink | null {
  const [searchParams] = useSearchParams();
  const uid = searchParams.get('uid');
  const token = searchParams.get('token');
  return useMemo(() => (uid && token ? {uid, token} : null), [uid, token]);
}
