import type {ReactNode} from 'react';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import type {LucideIcon} from 'lucide-react';
import {formatNumber, formatPercent} from '@/lib/format/number';
import {AppIcon} from '../AppIcon';

export interface StatCardProps {
  label: string;
  value: number | undefined;
  icon: LucideIcon;
  /** Opens the matching list (e.g. learners filtered by status); omit for a plain tile. */
  href?: string;
  /** Small line under the number. */
  detail?: string;
  /** How the number reads: a count (default) or a percentage. */
  unit?: 'count' | 'percent';
}

/** One big number with its label; the card links to the list behind it when there is one. */
export function StatCard({label, value, icon, href, detail, unit = 'count'}: StatCardProps) {
  const format = unit === 'percent' ? formatPercent : formatNumber;
  const number = value === undefined ? '–' : format(value);
  const body: ReactNode = (
    <VStack gap={3}>
      <HStack gap={2} vAlign="center">
        <AppIcon icon={icon} size="sm" color="secondary" />
        <Text type="label" color="secondary">
          {label}
        </Text>
      </HStack>
      <Text type="display-2" weight="bold" hasTabularNumbers>
        {number}
      </Text>
      {detail && (
        <Text type="supporting" color="secondary">
          {detail}
        </Text>
      )}
    </VStack>
  );
  return href ? (
    <ClickableCard href={href} label={label} padding={5} height="100%">
      {body}
    </ClickableCard>
  ) : (
    <Card padding={5} height="100%">
      {body}
    </Card>
  );
}
