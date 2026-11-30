import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {useParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {hasErrorCode} from '@/lib/api/errors';
import {
  BackLink,
  ErrorState,
  LoadingState,
  NotFoundState,
  Page,
  PageFrame,
} from '@/shared/components';
import {useNotify} from '@/shared/hooks/useNotify';
import {useCatalogCourse, useUpdateLesson} from '../api/queries';
import {SurveyEditorForm} from '../components/SurveyEditorForm';
import {toSurveyInput} from '../model/schemas';

const copy = content.catalog;

/** Write the questions of a survey lesson (item 5). */
export default function SurveyEditorPage() {
  const {courseId = '', lessonId = ''} = useParams();
  const notify = useNotify();
  const query = useCatalogCourse(courseId);
  const updateLesson = useUpdateLesson(courseId);
  const lesson = query.data?.modules
    .flatMap(module => module.lessons)
    .find(candidate => candidate.id === lessonId && candidate.kind === 'survey');
  usePageTitle(lesson?.title);

  if (query.isPending) return <LoadingState />;
  if (query.error && !hasErrorCode(query.error, 'course_not_found')) {
    return (
      <PageFrame width="readable">
        <ErrorState error={query.error} headingLevel={1} onRetry={() => void query.refetch()} />
      </PageFrame>
    );
  }
  if (!query.data || !lesson) {
    return (
      <PageFrame width="readable">
        <NotFoundState
          title={copy.survey.notFound.title}
          description={copy.survey.notFound.description}
          backHref={query.data ? paths.admin.course(courseId) : paths.admin.courses}
          backLabel={query.data ? copy.survey.back : copy.editor.back}
        />
      </PageFrame>
    );
  }

  const course = query.data;
  return (
    <Page
      width="readable"
      gap={8}
      eyebrow={
        <VStack gap={4}>
          <HStack>
            <BackLink href={paths.admin.course(course.id)} label={copy.survey.back} />
          </HStack>
          <Text type="supporting" color="secondary">
            {course.title}
          </Text>
        </VStack>
      }
      title={lesson.title}
      description={copy.lesson.summary.survey(lesson.survey?.questions.length ?? 0)}
    >
      <SurveyEditorForm
        key={lesson.id}
        lesson={lesson}
        onSave={async values => {
          const saved = await updateLesson.mutateAsync({
            lessonId: lesson.id,
            patch: {title: values.title.trim(), survey: toSurveyInput(values)},
          });
          notify.success(copy.survey.saved);
          return saved;
        }}
      />
    </Page>
  );
}
