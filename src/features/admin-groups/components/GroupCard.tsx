import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Heading} from '@astryxdesign/core/Heading';
import {StackItem} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
import {CoverImage, ProgressMeter} from '@/shared/components';
import {groupCoverOrDefault} from '@/shared/config/groupCovers';
import type {Group} from '../model/types';

export function GroupCard({group, href}: {group: Group; href: string}) {
  const copy = content.admin.groups;
  return (
    <ClickableCard
      href={href}
      label={group.name}
      padding={0}
      height="100%"
      className="overflow-hidden"
    >
      <VStack height="100%">
        <CoverImage src={groupCoverOrDefault(group.cover_url)} isRounded={false} />
        <StackItem size="fill" className="flex flex-col gap-3 p-4">
          <VStack gap={1}>
            <Heading level={2} weight="bold" maxLines={2}>
              {group.name}
            </Heading>
            {group.description && (
              <Text color="secondary" maxLines={2}>
                {group.description}
              </Text>
            )}
          </VStack>
          <StackItem size="fill" />
          <ProgressMeter
            label={copy.seatsLabel(group.name)}
            value={group.seats_used}
            max={group.seat_limit}
            formatValue={(used, limit) => copy.seats(used, limit)}
          />
        </StackItem>
      </VStack>
    </ClickableCard>
  );
}
