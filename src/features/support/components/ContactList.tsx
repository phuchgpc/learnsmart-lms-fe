import {Avatar} from '@astryxdesign/core/Avatar';
import {Button} from '@astryxdesign/core/Button';
import {Item} from '@astryxdesign/core/Item';
import {List} from '@astryxdesign/core/List';
import {Text} from '@astryxdesign/core/Text';
import {Mail} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';
import type {SupportContact} from '../model/types';

const copy = content.support.contacts;

export interface ContactListProps {
  contacts: readonly SupportContact[];
}

/** One row per group: its admin's name and email (a mailto link), under the group's name. */
export function ContactList({contacts}: ContactListProps) {
  return (
    <List hasDividers aria-label={copy.listLabel}>
      {contacts.map(({group, admin}) => (
        <Item
          key={group.id}
          as="li"
          startContent={
            admin ? <Avatar name={admin.full_name} size="lg" tooltip={false} /> : undefined
          }
          label={admin ? admin.full_name : group.name}
          description={admin ? group.name : undefined}
          endContent={
            admin ? (
              <Button
                variant="secondary"
                label={admin.email}
                aria-label={copy.email(admin.email)}
                icon={<AppIcon icon={Mail} />}
                href={`mailto:${admin.email}`}
              />
            ) : (
              <Text type="supporting" color="secondary">
                {copy.noAdmin}
              </Text>
            )
          }
        />
      ))}
    </List>
  );
}
