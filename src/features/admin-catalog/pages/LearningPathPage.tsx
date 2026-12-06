import {useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {MoreMenu} from '@astryxdesign/core/MoreMenu';
import {StackItem} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {PencilLine, Plus, Route, Trash2} from 'lucide-react';
import {useNavigate, useParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {usePermissions} from '@/features/auth';
import {hasErrorCode} from '@/lib/api/errors';
import {formatDate} from '@/lib/format/date';
import {
  AppIcon,
  BackLink,
  CoverImage,
  ErrorState,
  LoadingState,
  NotFoundState,
  Page,
  PageFrame,
  SectionHeader,
  StateMessage,
} from '@/shared/components';
import {ConfirmDialog} from '@/shared/components/data';
import {useDisclosure} from '@/shared/hooks/useDisclosure';
import {useNotify} from '@/shared/hooks/useNotify';
import {
  useDeleteLearningPath,
  useLearningPath,
  usePathCourseOptions,
  useSetPathCourses,
} from '../api/queries';
import {AddPathCoursesDialog} from '../components/AddPathCoursesDialog';
import {LearningPathInfoDialog} from '../components/LearningPathInfoDialog';
import {PathCoursesList} from '../components/PathCoursesList';
import type {PathCourse} from '../model/types';

const copy = content.catalog;

function moveTo<T extends {id: string}>(items: readonly T[], id: string, to: number): T[] {
  const next = items.filter(item => item.id !== id);
  const item = items.find(candidate => candidate.id === id);
  if (item) next.splice(to, 0, item);
  return next;
}

/**
 * One learning path: its info and its courses in learning order. Master admins edit all of it;
 * a course admin only adds, removes and reorders the courses given to their group.
 */
export default function LearningPathPage() {
  const {pathId = ''} = useParams();
  const navigate = useNavigate();
  const notify = useNotify();
  const {can} = usePermissions();
  const isMaster = can('catalog.manage');
  const query = useLearningPath(pathId);
  // What the user may add: every course, or the ones given to their group.
  const options = usePathCourseOptions();
  const setCourses = useSetPathCourses(pathId);
  const deletePath = useDeleteLearningPath();
  const infoDialog = useDisclosure();
  const addDialog = useDisclosure();
  const [isRemoving, setIsRemoving] = useState(false);
  usePageTitle(query.data?.title);

  if (query.isPending) return <LoadingState />;
  if (hasErrorCode(query.error, 'learning_path_not_found')) {
    return (
      <PageFrame width="readable">
        <NotFoundState
          title={copy.paths.detail.notFound.title}
          description={copy.paths.detail.notFound.description}
          backHref={paths.admin.learningPaths}
          backLabel={copy.paths.detail.back}
        />
      </PageFrame>
    );
  }
  if (query.error || !query.data) {
    return (
      <PageFrame width="readable">
        <ErrorState error={query.error} headingLevel={1} onRetry={() => void query.refetch()} />
      </PageFrame>
    );
  }

  const path = query.data;
  const available = options.data ?? [];
  const addable = available.filter(course => !path.courses.some(item => item.id === course.id));

  const save = (courses: PathCourse[], message?: string) =>
    setCourses.mutate(courses, {
      onSuccess: () => message && notify.success(message),
      onError: notify.error,
    });

  const add = (courseIds: string[]) => {
    const added = available.filter(course => courseIds.includes(course.id));
    save([...path.courses, ...added], copy.paths.add.done(added.length));
  };

  const confirmRemove = async () => {
    try {
      await deletePath.mutateAsync(path.id);
      notify.success(copy.paths.confirmRemove.done);
      void navigate(paths.admin.learningPaths);
    } catch (error) {
      notify.error(error);
    } finally {
      setIsRemoving(false);
    }
  };

  const addButton = (
    <Button
      variant="secondary"
      label={copy.paths.detail.addCourses}
      icon={<AppIcon icon={Plus} />}
      onClick={addDialog.open}
    />
  );

  return (
    <Page
      width="readable"
      gap={8}
      eyebrow={
        <VStack gap={4}>
          <HStack>
            <BackLink href={paths.admin.learningPaths} label={copy.paths.detail.back} />
          </HStack>
          <Text type="supporting" color="secondary">
            {copy.paths.detail.eyebrow}
          </Text>
        </VStack>
      }
      title={path.title}
      description={path.description}
      actions={
        isMaster && (
          <HStack gap={2} vAlign="center">
            <Button
              variant="secondary"
              label={copy.paths.actions.editInfo}
              icon={<AppIcon icon={PencilLine} />}
              onClick={infoDialog.open}
            />
            <MoreMenu
              label={copy.paths.detail.moreActions}
              alignment="end"
              items={[
                {
                  id: 'remove',
                  label: copy.paths.actions.remove,
                  icon: <AppIcon icon={Trash2} />,
                  variant: 'destructive',
                  onClick: () => setIsRemoving(true),
                },
              ]}
            />
          </HStack>
        )
      }
    >
      <HStack gap={4} vAlign="center" wrap="wrap">
        <StackItem className="w-40 shrink-0">
          <CoverImage src={path.cover_url} fallbackIcon={Route} />
        </StackItem>
        <Text type="supporting" color="secondary">
          {copy.meta(
            copy.counts.courses(path.courses.length),
            copy.updatedAt(formatDate(path.updated_at)),
          )}
        </Text>
      </HStack>

      <VStack gap={4}>
        <SectionHeader
          title={copy.paths.detail.coursesTitle}
          description={
            isMaster
              ? path.courses.length
                ? copy.paths.detail.coursesDescription
                : undefined
              : copy.paths.detail.courseAdminNote
          }
          action={path.courses.length ? addButton : undefined}
        />
        {path.courses.length === 0 ? (
          <StateMessage
            icon={Route}
            title={copy.paths.detail.empty.title}
            description={copy.paths.detail.empty.description}
            headingLevel={3}
            actions={addButton}
          />
        ) : (
          <PathCoursesList
            courses={path.courses}
            courseHref={isMaster ? paths.admin.course : undefined}
            onReorder={(courseId, to) => save(moveTo(path.courses, courseId, to))}
            onRemove={course =>
              save(
                path.courses.filter(item => item.id !== course.id),
                copy.paths.detail.courseRemoved,
              )
            }
          />
        )}
      </VStack>

      {isMaster && (
        <LearningPathInfoDialog
          path={path}
          isOpen={infoDialog.isOpen}
          onOpenChange={infoDialog.setIsOpen}
        />
      )}
      <AddPathCoursesDialog
        isOpen={addDialog.isOpen}
        onOpenChange={addDialog.setIsOpen}
        courses={addable}
        onAdd={add}
      />
      {isMaster && (
        <ConfirmDialog
          isOpen={isRemoving}
          onOpenChange={setIsRemoving}
          title={copy.paths.confirmRemove.title(path.title)}
          description={copy.paths.confirmRemove.description}
          actionLabel={copy.paths.confirmRemove.action}
          onConfirm={confirmRemove}
          isLoading={deletePath.isPending}
        />
      )}
    </Page>
  );
}
