import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {MoreMenu} from '@astryxdesign/core/MoreMenu';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {Award, EyeOff, FolderPlus, PencilLine, Send, Trash2, UsersRound} from 'lucide-react';
import {useNavigate, useParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {usePermissions} from '@/features/auth/hooks/usePermissions';
import {hasErrorCode} from '@/lib/api/errors';
import {formatDate} from '@/lib/format/date';
import {
  AppIcon,
  BackLink,
  ErrorState,
  LoadingState,
  NotFoundState,
  Page,
  PageFrame,
  SectionHeader,
  StateMessage,
} from '@/shared/components';
import {useDisclosure} from '@/shared/hooks/useDisclosure';
import {useCatalogCourse} from '../api/queries';
import {CourseGroupsDialog} from '../components/CourseGroupsDialog';
import {CourseStatusBadge} from '../components/CourseStatusBadge';
import {ModuleSection} from '../components/ModuleSection';
import {useCourseActions} from '../hooks/useCourseActions';
import {useCourseOutline} from '../hooks/useCourseOutline';

const copy = content.catalog;

/** One course: publish state, info, and its modules → lessons (item 4, 21). */
export default function CourseEditorPage() {
  const {courseId = ''} = useParams();
  const navigate = useNavigate();
  const query = useCatalogCourse(courseId);
  const course = query.data;
  const {can} = usePermissions();
  const groupsDialog = useDisclosure();
  usePageTitle(course?.title);
  const actions = useCourseActions(course, {
    onRemoved: () => void navigate(paths.admin.courses),
  });
  const outline = useCourseOutline(course, {
    onSurveyCreated: lessonId => void navigate(paths.admin.courseSurvey(courseId, lessonId)),
  });

  if (query.isPending) return <LoadingState />;
  if (hasErrorCode(query.error, 'course_not_found')) {
    return (
      <PageFrame width="readable">
        <NotFoundState
          title={copy.editor.notFound.title}
          description={copy.editor.notFound.description}
          backHref={paths.admin.courses}
          backLabel={copy.editor.back}
        />
      </PageFrame>
    );
  }
  if (query.error || !course) {
    return (
      <PageFrame width="readable">
        <ErrorState error={query.error} headingLevel={1} onRetry={() => void query.refetch()} />
      </PageFrame>
    );
  }

  const isPublished = course.status === 'published';
  const admins = course.admins.map(admin => admin.full_name).join(', ');
  const addModuleButton = (
    <Button
      variant="secondary"
      label={copy.editor.addModule}
      icon={<AppIcon icon={FolderPlus} />}
      onClick={outline.onAddModule}
    />
  );

  return (
    <Page
      gap={8}
      eyebrow={
        <VStack gap={4}>
          <HStack>
            <BackLink href={paths.admin.courses} label={copy.editor.back} />
          </HStack>
          <Text type="supporting" color="secondary">
            {copy.editor.eyebrow}
          </Text>
        </VStack>
      }
      title={course.title}
      description={course.description}
      actions={
        <HStack gap={2} vAlign="center">
          <Button
            variant="secondary"
            label={copy.courseGroups.open}
            icon={<AppIcon icon={UsersRound} />}
            onClick={groupsDialog.open}
          />
          {isPublished ? (
            <Button
              variant="secondary"
              label={copy.courseActions.unpublish}
              icon={<AppIcon icon={EyeOff} />}
              onClick={() => actions.run('unpublish')}
            />
          ) : (
            <Button
              variant="primary"
              label={copy.courseActions.publish}
              icon={<AppIcon icon={Send} />}
              onClick={() => actions.run('publish')}
            />
          )}
          <MoreMenu
            label={copy.editor.moreActions}
            alignment="end"
            items={[
              {
                id: 'editInfo',
                label: copy.courseActions.editInfo,
                icon: <AppIcon icon={PencilLine} />,
                onClick: () => actions.run('editInfo'),
              },
              // Master admins set the certificate template of each course (SAD 5.7).
              ...(can('certificates.manage')
                ? [
                    {
                      id: 'certificate',
                      label: copy.courseActions.certificate,
                      icon: <AppIcon icon={Award} />,
                      href: paths.admin.certificateTemplate(course.id),
                    },
                  ]
                : []),
              {
                id: 'remove',
                label: copy.courseActions.remove,
                icon: <AppIcon icon={Trash2} />,
                variant: 'destructive',
                isDisabled: course.group_count > 0,
                description:
                  course.group_count > 0
                    ? copy.courseActions.removeBlocked(course.group_count)
                    : undefined,
                onClick: () => actions.run('remove'),
              },
            ]}
          />
        </HStack>
      }
    >
      <VStack gap={4}>
        <HStack gap={3} vAlign="center" wrap="wrap">
          <CourseStatusBadge status={course.status} />
          {course.is_required && (
            <Badge variant="brand-soft" label={content.catalog.courseInfo.badges.required} />
          )}
          {course.is_sequential && (
            <Badge variant="neutral-soft" label={content.catalog.courseInfo.badges.sequential} />
          )}
          <Text type="supporting" color="secondary">
            {copy.meta(
              copy.counts.modules(course.module_count),
              copy.counts.lessons(course.lesson_count),
              copy.counts.groups(course.group_count),
              admins ? copy.admins(admins) : copy.noAdmins,
              copy.updatedAt(formatDate(course.updated_at)),
            )}
          </Text>
        </HStack>
        {isPublished && (
          <Banner
            status="info"
            title={copy.editor.publishedNotice.title}
            description={copy.editor.publishedNotice.description}
            collapsible={false}
          />
        )}
      </VStack>

      <VStack gap={4}>
        <SectionHeader
          title={copy.editor.contentTitle}
          description={course.modules.length ? copy.editor.contentDescription : undefined}
          action={course.modules.length ? addModuleButton : undefined}
        />
        {course.modules.length === 0 ? (
          <StateMessage
            icon={FolderPlus}
            title={copy.editor.empty.title}
            description={copy.editor.empty.description}
            headingLevel={3}
            actions={addModuleButton}
          />
        ) : (
          course.modules.map((module, index) => (
            <ModuleSection
              key={module.id}
              module={module}
              index={index}
              moduleCount={course.modules.length}
              surveyHref={lessonId => paths.admin.courseSurvey(course.id, lessonId)}
              onModuleAction={outline.onModuleAction}
              onLessonAction={outline.onLessonAction}
              onReorderLesson={outline.onReorderLesson}
              onAddLesson={outline.onAddLesson}
            />
          ))
        )}
      </VStack>

      {actions.dialogs}
      {outline.dialogs}
      <CourseGroupsDialog
        course={course}
        isOpen={groupsDialog.isOpen}
        onOpenChange={groupsDialog.setIsOpen}
      />
    </Page>
  );
}
