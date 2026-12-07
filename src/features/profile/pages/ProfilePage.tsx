import {useId} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {HStack} from '@astryxdesign/core/HStack';
import {VStack} from '@astryxdesign/core/VStack';
import {Award, CircleCheckBig, LogOut} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {features} from '@/config/features';
import {content} from '@/content/vi';
import {useAuth} from '@/features/auth';
import {
  CertificateList,
  useCertificates,
  useCourses,
  useDownloadCertificate,
  type Certificate,
} from '@/features/learner';
import {
  AppIcon,
  ErrorState,
  LoadingState,
  Page,
  SectionHeader,
  StateMessage,
} from '@/shared/components';
import {useDisclosure} from '@/shared/hooks/useDisclosure';
import {useNotify} from '@/shared/hooks/useNotify';
import {useRemoveAvatar} from '../api/queries';
import {AvatarDialog} from '../components/AvatarDialog';
import {CompletedCourseList} from '../components/CompletedCourseList';
import {ProfileInfoCard} from '../components/ProfileInfoCard';

/** Every course of the learner fits one page (the API caps a page at 100). */
const ALL_COURSES = {pageSize: 100} as const;

/**
 * The learner's profile: personal details (only the avatar is theirs to change), the courses
 * they have finished, their certificates, and signing out.
 */
export default function ProfilePage() {
  const copy = content.profile;
  const {user, logout} = useAuth();
  const notify = useNotify();
  const avatarDialog = useDisclosure();
  const removeAvatar = useRemoveAvatar();
  const infoId = useId();
  const coursesId = useId();
  const certificatesId = useId();

  const courses = useCourses(ALL_COURSES);
  const completed = courses.data?.results.filter(course => course.status === 'completed') ?? [];
  const certificates = useCertificates({isEnabled: features.certificates});
  const download = useDownloadCertificate();

  if (!user) return null;

  const onRemoveAvatar = () =>
    removeAvatar.mutate(undefined, {
      onSuccess: () => notify.success(copy.info.avatarRemoved),
      onError: notify.error,
    });

  const onDownload = (certificate: Certificate) =>
    download.mutate(
      {
        certificateId: certificate.id,
        filename: content.learner.certificates.filename(certificate.course_title),
      },
      {onError: notify.error},
    );

  return (
    <Page width="readable" gap={10} title={copy.pageTitle}>
      <VStack as="section" gap={4} aria-labelledby={infoId}>
        <SectionHeader id={infoId} title={copy.info.title} />
        <ProfileInfoCard
          fullName={user.fullName}
          email={user.email}
          employeeCode={user.employeeCode}
          avatarUrl={user.avatarUrl}
          onChangeAvatar={features.avatarUpload ? avatarDialog.open : undefined}
          onRemoveAvatar={onRemoveAvatar}
          isRemovingAvatar={removeAvatar.isPending}
          supportHref={paths.support}
        />
      </VStack>

      <VStack as="section" gap={4} aria-labelledby={coursesId}>
        <SectionHeader id={coursesId} title={copy.completed.title} />
        <Card padding={2}>
          {courses.isPending ? (
            <LoadingState />
          ) : courses.error ? (
            <ErrorState error={courses.error} onRetry={() => void courses.refetch()} />
          ) : completed.length === 0 ? (
            <StateMessage
              icon={CircleCheckBig}
              title={copy.completed.empty.title}
              headingLevel={3}
              isCompact
            />
          ) : (
            <CompletedCourseList courses={completed} courseHref={paths.course} />
          )}
        </Card>
      </VStack>

      {features.certificates && (
        <VStack as="section" gap={4} aria-labelledby={certificatesId}>
          <SectionHeader id={certificatesId} title={copy.certificates.title} />
          <Card padding={2}>
            {certificates.isPending ? (
              <LoadingState />
            ) : certificates.error ? (
              <ErrorState error={certificates.error} onRetry={() => void certificates.refetch()} />
            ) : certificates.data.results.length === 0 ? (
              <StateMessage
                icon={Award}
                title={content.learner.certificates.empty.title}
                headingLevel={3}
                isCompact
              />
            ) : (
              <CertificateList
                certificates={certificates.data.results}
                onDownload={onDownload}
                pendingId={download.isPending ? download.variables?.certificateId : undefined}
              />
            )}
          </Card>
        </VStack>
      )}

      <HStack hAlign="center">
        <Button
          variant="secondary"
          label={copy.logout}
          icon={<AppIcon icon={LogOut} />}
          onClick={() => void logout()}
        />
      </HStack>

      {features.avatarUpload && (
        <AvatarDialog
          fullName={user.fullName}
          isOpen={avatarDialog.isOpen}
          onOpenChange={avatarDialog.setIsOpen}
        />
      )}
    </Page>
  );
}
