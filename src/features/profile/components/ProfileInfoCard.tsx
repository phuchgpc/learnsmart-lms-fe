import {Avatar} from '@astryxdesign/core/Avatar';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {Pencil} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';

const copy = content.profile.info;

export interface ProfileInfoCardProps {
  fullName: string;
  email: string;
  /** Shown only when the learner has one. */
  employeeCode: string | null;
  avatarUrl: string | null;
  /** Opens the avatar dialog; without it there is no "change" button (no upload API). */
  onChangeAvatar?: () => void;
  onRemoveAvatar: () => void;
  isRemovingAvatar: boolean;
  supportHref: string;
}

/**
 * The learner's own details, in one centred column: the avatar (theirs to change), then name,
 * email and employee code, which only their group admin changes (read-only here, with a pointer
 * to the support page).
 */
export function ProfileInfoCard({
  fullName,
  email,
  employeeCode,
  avatarUrl,
  onChangeAvatar,
  // onRemoveAvatar / isRemovingAvatar: the "Xoá ảnh" button is switched off for now.
  supportHref,
}: ProfileInfoCardProps) {
  return (
    <Card padding={8}>
      <VStack gap={6} hAlign="center" className="text-center">
        <VStack gap={3} hAlign="center">
          {/* The pencil sits on the circle's lower-right edge; it is a sibling of the avatar,
              not its `status` slot, because the avatar root is role="img" and would hide it. */}
          <VStack className="relative">
            <Avatar name={fullName} src={avatarUrl ?? undefined} size="xl" tooltip={false} />
            {onChangeAvatar && (
              <IconButton
                variant="secondary"
                size="sm"
                elevation="low"
                label={copy.changeAvatar}
                tooltip={copy.changeAvatar}
                icon={<AppIcon icon={Pencil} />}
                onClick={onChangeAvatar}
                className="absolute -right-1 -bottom-1 rounded-full"
              />
            )}
          </VStack>
          {/* {avatarUrl && (
            <Button
              variant="ghost"
              size="sm"
              label={copy.removeAvatar}
              icon={<AppIcon icon={Trash2} />}
              isLoading={isRemovingAvatar}
              onClick={onRemoveAvatar}
            />
          )} */}
        </VStack>

        <VStack gap={1} hAlign="center">
          {/* Looks like an h1; read as h2 under the page's (screen-reader) h1. */}
          <Heading level={1} accessibilityLevel={2} weight="bold">
            {fullName}
          </Heading>
          <Text size="lg" color="secondary">
            {email}
          </Text>
          {employeeCode && <Text color="secondary">{copy.employeeCode(employeeCode)}</Text>}
        </VStack>

        <VStack gap={0.5} hAlign="center">
          <HStack gap={1.5} vAlign="center" hAlign="center">
            {/* <AppIcon icon={Lock} size="sm" color="secondary" /> */}
            {/* <Text type="supporting" color="secondary">
              {copy.lockedNote}
            </Text> */}
          </HStack>
          <Link href={supportHref} type="supporting" color="primary" className="opacity-50">
            {copy.askAdmin}
          </Link>
        </VStack>
      </VStack>
    </Card>
  );
}
