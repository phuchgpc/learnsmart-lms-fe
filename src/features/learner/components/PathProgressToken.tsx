import {Token} from '@astryxdesign/core/Token';
import {Tooltip} from '@astryxdesign/core/Tooltip';
import {content} from '@/content/vi';
import {ProgressRing} from '@/shared/components';

export interface PathProgressTokenProps {
  completed: number;
  total: number;
  /** The learning path's page, with all its courses. */
  href: string;
}

/**
 * Compact path progress beside the path's title: a ring and "2/6". Hover or focus spells it
 * out ("2/6 khoá hoàn thành"); a click opens the path.
 */
export function PathProgressToken({completed, total, href}: PathProgressTokenProps) {
  const copy = content.learner.path;
  return (
    <Tooltip content={copy.progress(completed, total)} hasHoverIndication={false}>
      <Token
        href={href}
        label={copy.progressShort(completed, total)}
        icon={<ProgressRing value={total ? (completed / total) * 100 : 0} />}
      />
    </Tooltip>
  );
}
