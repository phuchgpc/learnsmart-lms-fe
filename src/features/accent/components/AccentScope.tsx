import {useLayoutEffect, useMemo, useRef, type ReactNode} from 'react';
import {VStack} from '@astryxdesign/core/VStack';
import {deriveAccent} from '@/lib/color/accent';
import {ACCENT_VARIABLES} from '../model/source';

export interface AccentScopeProps {
  /** `#rrggbb` the children wear. */
  color: string;
  className?: string;
  children: ReactNode;
}

/**
 * Shows its children in an accent color of its own, whatever the page wears — a preview of a
 * color before it is saved. The tokens are set on this element only (not on the page).
 */
export function AccentScope({color, className, children}: AccentScopeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const palette = useMemo(() => deriveAccent(color), [color]);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const entries = (Object.keys(ACCENT_VARIABLES) as (keyof typeof ACCENT_VARIABLES)[]).map(
      key => [ACCENT_VARIABLES[key], palette[key]] as const,
    );
    for (const [name, value] of entries) element.style.setProperty(name, value);
    return () => {
      for (const [name] of entries) element.style.removeProperty(name);
    };
  }, [palette]);

  return (
    <VStack ref={ref} className={className}>
      {children}
    </VStack>
  );
}
