import type {ReactNode} from 'react';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import type {LucideIcon} from 'lucide-react';
import {IconTile} from '@/shared/components/IconTile';

export interface AuthPanelProps {
  title: string;
  description?: string;
  /** Result screens (email sent, link expired) lead with an icon. */
  icon?: LucideIcon;
  children?: ReactNode;
  /** Secondary navigation under the content (e.g. back to sign in). */
  footer?: ReactNode;
}

/** Content block of an auth screen: bold display heading, one short line, then the form. */
export function AuthPanel({title, description, icon, children, footer}: AuthPanelProps) {
  return (
    <VStack gap={8}>
      <VStack gap={3}>
        {icon && <IconTile icon={icon} size="lg" />}
        <Heading level={1} type="display-1" weight="bold" textWrap="balance">
          {title}
        </Heading>
        {description && (
          <Text type="large" color="secondary" textWrap="pretty">
            {description}
          </Text>
        )}
      </VStack>
      {children}
      {footer}
    </VStack>
  );
}
