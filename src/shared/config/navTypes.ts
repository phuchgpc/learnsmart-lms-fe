import type {LucideIcon} from 'lucide-react';
import type {Permission} from '@/features/auth';

export interface NavItemConfig {
  key: string;
  label: string;
  to: string;
  icon: LucideIcon;
  /** Hidden when the user lacks this permission. */
  requires?: Permission;
  /** `exact`: selected only on `to` itself; `prefix` (default): also on its sub-pages. */
  match?: 'exact' | 'prefix';
}

export interface NavSectionConfig {
  key: string;
  title: string;
  items: NavItemConfig[];
}
