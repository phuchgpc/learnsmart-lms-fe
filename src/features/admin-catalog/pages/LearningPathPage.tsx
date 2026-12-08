import {useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {IconButton} from '@astryxdesign/core/IconButton';
import {VStack} from '@astryxdesign/core/VStack';
import {PencilLine, Plus, Route, Trash2} from 'lucide-react';
import {useNavigate, useParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {useCurrentGroup} from '@/features/admin-groups/hooks/useCurrentGroup';
import {hasErrorCode} from '@/lib/api/errors';
import {
  AppIcon,
  BackLink,
  CoverHero,
  ErrorState,
  HeroStats,
  LoadingState,
  NotFoundState,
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
 * One of the group's learning paths (inside the group's area): its info (title, description,
 * cover) in the hero learners see, and its courses in learning order. The course admin edits
 * all of it; the group admin only reads.
 */
export default function LearningPathPage() {
  const group = useCurrentGroup();
  const {pathId = ''} = useParams();
  const navigate = useNavigate();
  const notify = useNotify();
  const query = useLearningPath(group.id, pathId);
  // What may be added: the courses given to the group.
  const options = usePathCourseOptions(group.id);
  const setCourses = useSetPathCourses(group.id, pathId);
  const deletePath = useDeleteLearningPath(group.id);
  const listHref = paths.admin.groupLearningPaths(group.id);
  const infoDialog = useDisclosure();
  const addDialog = useDisclosure();
  const [isRemoving, setIsRemoving] = useState(false);
  const canEdit = group.is_course_admin;
  usePageTitle(query.data?.title);

  if (query.isPending) return <LoadingState />;
  if (hasErrorCode(query.error, 'learning_path_not_found')) {
    return (
      <NotFoundState
        headingLevel={2}
        title={copy.paths.detail.notFound.title}
        description={copy.paths.detail.notFound.description}
        backHref={listHref}
        backLabel={copy.paths.detail.back}
      />
    );
  }
  if (query.error || !query.data) {
    return <ErrorState error={query.error} headingLevel={2} onRetry={() => void query.refetch()} />;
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
      void navigate(listHref);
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
    <VStack gap={8}>
      <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
        <BackLink href={listHref} label={copy.paths.detail.back} />
        {canEdit && (
          <HStack gap={2} vAlign="center">
            <Button
              variant="secondary"
              label={copy.paths.actions.editInfo}
              icon={<AppIcon icon={PencilLine} />}
              onClick={infoDialog.open}
            />
            <IconButton
              variant="secondary"
              label={copy.paths.actions.remove}
              tooltip={copy.paths.actions.remove}
              icon={<AppIcon icon={Trash2} />}
              onClick={() => setIsRemoving(true)}
            />
          </HStack>
        )}
      </HStack>

      {/* The same hero learners see on the path's page; its title is the page's h1. */}
      <CoverHero
        coverUrl={path.cover_url}
        overline={copy.paths.detail.overline}
        title={path.title}
        headingLevel={2}
        description={path.description}
      >
        <HeroStats items={[copy.paths.detail.stat(path.courses.length)]} />
      </CoverHero>

      <VStack gap={4}>
        <SectionHeader
          title={copy.paths.detail.coursesTitle}
          description={path.courses.length ? copy.paths.detail.coursesDescription : undefined}
          action={canEdit && path.courses.length ? addButton : undefined}
        />
        {path.courses.length === 0 ? (
          <StateMessage
            icon={Route}
            title={copy.paths.detail.empty.title}
            description={copy.paths.detail.empty.description}
            headingLevel={3}
            actions={canEdit ? addButton : undefined}
          />
        ) : (
          <PathCoursesList
            courses={path.courses}
            onReorder={
              canEdit ? (courseId, to) => save(moveTo(path.courses, courseId, to)) : undefined
            }
            onRemove={
              canEdit
                ? course =>
                    save(
                      path.courses.filter(item => item.id !== course.id),
                      copy.paths.detail.courseRemoved,
                    )
                : undefined
            }
          />
        )}
      </VStack>

      <LearningPathInfoDialog
        groupId={group.id}
        path={path}
        isOpen={infoDialog.isOpen}
        onOpenChange={infoDialog.setIsOpen}
      />
      <AddPathCoursesDialog
        isOpen={addDialog.isOpen}
        onOpenChange={addDialog.setIsOpen}
        courses={addable}
        onAdd={add}
      />
      <ConfirmDialog
        isOpen={isRemoving}
        onOpenChange={setIsRemoving}
        title={copy.paths.confirmRemove.title(path.title)}
        description={copy.paths.confirmRemove.description}
        actionLabel={copy.paths.confirmRemove.action}
        onConfirm={confirmRemove}
        isLoading={deletePath.isPending}
      />
    </VStack>
  );
}
