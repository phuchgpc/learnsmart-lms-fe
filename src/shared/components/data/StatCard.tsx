import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import type {LucideIcon} from 'lucide-react';
import {formatNumber} from '@/lib/format/number';
import {AppIcon} from '../AppIcon';

export interface StatCardProps {
  label: string;
  value: number | undefined;
  icon: LucideIcon;
  /** Opens the matching list (e.g. learners filtered by status). */
  href: string;
  /** Small line under the number. */
  detail?: string;
}

/** One big number with its label; the card links to the list behind it. */
export function StatCard({label, value, icon, href, detail}: StatCardProps) {
  return (
    <ClickableCard href={href} label={label} padding={5} height="100%">
      <VStack gap={3}>
        <HStack gap={2} vAlign="center">
          <AppIcon icon={icon} size="sm" color="secondary" />
          <Text type="label" color="secondary">
            {label}
          </Text>
        </HStack>
        <Text type="display-2" weight="bold" hasTabularNumbers>
          {value === undefined ? '–' : formatNumber(value)}
        </Text>
        {detail && (
          <Text type="supporting" color="secondary">
            {detail}
          </Text>
        )}
      </VStack>
    </ClickableCard>
  );
}
