import {Button} from '@astryxdesign/core/Button';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {StackItem} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {Pencil, UsersRound} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon, CoverImage} from '@/shared/components';
import type {Group} from '../model/types';

export interface GroupHeaderProps {
  group: Group;
  /** Only group admins can edit the group. */
  onEdit?: () => void;
}

/** Group name (the page's h1), cover thumbnail, description, seats and the edit action. */
export function GroupHeader({group, onEdit}: GroupHeaderProps) {
  const copy = content.admin;
  return (
    <HStack gap={5} hAlign="between" vAlign="center" wrap="wrap">
      <HStack gap={4} vAlign="center">
        <StackItem className="w-28 shrink-0">
          <CoverImage src={group.cover_url} ratio={4 / 3} fallbackIcon={UsersRound} />
        </StackItem>
        <VStack gap={1}>
          <Heading level={1} type="display-3" weight="bold">
            {group.name}
          </Heading>
          {group.description && (
            <Text color="secondary" maxLines={2}>
              {group.description}
            </Text>
          )}
          <Text type="supporting" color="secondary">
            {copy.groups.seats(group.seats_used, group.seat_limit)}
          </Text>
        </VStack>
      </HStack>
      {onEdit && (
        <Button
          variant="secondary"
          label={copy.group.edit.open}
          icon={<AppIcon icon={Pencil} />}
          onClick={onEdit}
        />
      )}
    </HStack>
  );
}
