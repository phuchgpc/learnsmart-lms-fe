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

/** Content block of an auth screen: centered bold heading, one short line, then the form. */
export function AuthPanel({title, description, icon, children, footer}: AuthPanelProps) {
  return (
    <VStack gap={8}>
      <VStack gap={2} hAlign="center" className="pb-4">
        {icon && <IconTile icon={icon} size="lg" tone="dark" />}
        <Heading
          level={1}
          type="display-2"
          weight="bold"
          justify="center"
          textWrap="balance"
          className="pt-10 pb-2"
        >
          {title}
        </Heading>
        {description && (
          <Text color="secondary" justify="center" textWrap="pretty">
            {description}
          </Text>
        )}
      </VStack>
      {children}
      {footer && <VStack hAlign="center">{footer}</VStack>}
    </VStack>
  );
}
