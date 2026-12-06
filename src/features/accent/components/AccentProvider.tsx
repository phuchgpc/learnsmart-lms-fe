import {useLayoutEffect, useMemo, useState, type ReactNode} from 'react';
import {AccentContext} from '../model/accentContext';
import {accentCss, type AccentSource} from '../model/source';

/**
 * Owns the app's accent color. Pages ask for one with `useAccentSource`; this writes it as
 * CSS custom properties (see `accentCss`) in an adopted stylesheet, so no element carries an
 * inline style and the change lands before the next paint.
 */
export function AccentProvider({children}: {children: ReactNode}) {
  const [source, setSource] = useState<AccentSource | null>(null);
  const css = useMemo(() => accentCss(source), [source]);

  useLayoutEffect(() => {
    if (!css || !('adoptedStyleSheets' in document)) return;
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    return () => {
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(other => other !== sheet);
    };
  }, [css]);

  return <AccentContext value={setSource}>{children}</AccentContext>;
}
