import {useOutletContext} from 'react-router';
import type {Group} from '../model/types';

export interface GroupOutletContext {
  group: Group;
}

/** The group loaded by GroupLayout, for its tab pages. */
export function useCurrentGroup(): Group {
  return useOutletContext<GroupOutletContext>().group;
}
