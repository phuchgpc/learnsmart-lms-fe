import {useId} from 'react';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {Tab, TabList} from '@astryxdesign/core/TabList';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {ClipboardList, Download} from 'lucide-react';
import {useParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {useCurrentGroup} from '@/features/admin-groups/hooks/useCurrentGroup';
import {hasErrorCode} from '@/lib/api/errors';
import {formatNumber} from '@/lib/format/number';
import {
  AppIcon,
  BackLink,
  ErrorState,
  LoadingState,
  NotFoundState,
  SectionHeader,
  StateMessage,
} from '@/shared/components';
import {ListEmpty, SearchField, TableFooter} from '@/shared/components/data';
import {useListParams} from '@/shared/hooks/useListParams';
import {useNotify} from '@/shared/hooks/useNotify';
import {useExportSurvey, useSurveyResponses, useSurveyResults} from '../api/queries';
import {SurveyQuestionCard} from '../components/SurveyQuestionCard';
import {SurveyResponseList} from '../components/SurveyResponseList';

const FILTERS = ['view', 'q'] as const;
const VIEWS = ['summary', 'responses'] as const;
type View = (typeof VIEWS)[number];

const copy = content.reports.surveyResults;
const {meta} = content.reports;

/** One survey of the group: answers summed per question, every response, CSV export. */
export default function SurveyResultsPage() {
  const group = useCurrentGroup();
  const {courseId = '', lessonId = ''} = useParams();
  const headingId = useId();
  const panelId = useId();
  const notify = useNotify();

  const list = useListParams(FILTERS);
  const view: View = list.filters.view === 'responses' ? 'responses' : 'summary';
  const results = useSurveyResults(group.id, lessonId);
  const responses = useSurveyResponses(
    group.id,
    lessonId,
    {search: list.filters.q, page: list.page, pageSize: list.pageSize},
    view === 'responses',
  );
  const exportSurvey = useExportSurvey(group.id, lessonId);
  usePageTitle(results.data && meta(results.data.lesson.title, group.name));

  const backHref = paths.admin.groupCourseReport(group.id, courseId);
  const showView = (next: View) => list.setFilter('view', next === 'summary' ? undefined : next);

  if (results.isPending) return <LoadingState />;
  if (hasErrorCode(results.error, 'survey_not_found')) {
    return (
      <NotFoundState
        headingLevel={2}
        title={copy.notFound.title}
        description={copy.notFound.description}
        backHref={backHref}
        backLabel={copy.back}
      />
    );
  }
  if (results.error) {
    return (
      <ErrorState error={results.error} headingLevel={2} onRetry={() => void results.refetch()} />
    );
  }

  const survey = results.data;
  const viewLabels: Record<View, string> = {
    summary: copy.views.summary,
    responses: copy.views.responses,
  };

  return (
    <VStack as="section" gap={6} aria-labelledby={headingId}>
      <VStack gap={4}>
        <HStack>
          <BackLink href={backHref} label={copy.back} />
        </HStack>
        <VStack gap={1}>
          <Text type="supporting" color="secondary">
            {copy.eyebrow}
          </Text>
          <SectionHeader
            id={headingId}
            title={survey.lesson.title}
            description={survey.description}
            meta={meta(survey.course.title, copy.respondents(survey.responses, survey.learners))}
            action={
              <Button
                variant="secondary"
                label={copy.export}
                icon={<AppIcon icon={Download} />}
                isDisabled={survey.responses === 0}
                isLoading={exportSurvey.isPending}
                onClick={() =>
                  exportSurvey.mutate(copy.exportFilename(survey.lesson.title), {
                    onError: notify.error,
                  })
                }
              />
            }
          />
        </VStack>
        <Text type="supporting" color="secondary">
          {content.reports.scopeNote}
        </Text>
      </VStack>

      <TabList
        value={view}
        onChange={next => showView(next === 'responses' ? 'responses' : 'summary')}
        hasDivider
        aria-label={copy.views.label}
      >
        {VIEWS.map(key => (
          <Tab
            key={key}
            value={key}
            label={viewLabels[key]}
            panelId={panelId}
            endContent={
              key === 'responses' ? (
                <Badge variant="neutral" label={formatNumber(survey.responses)} />
              ) : undefined
            }
          />
        ))}
      </TabList>

      <VStack id={panelId} role="tabpanel" aria-label={viewLabels[view]} gap={4}>
        {view === 'summary' ? (
          survey.responses === 0 ? (
            <StateMessage
              icon={ClipboardList}
              headingLevel={3}
              title={copy.noResponses.title}
              description={copy.noResponses.description}
            />
          ) : (
            survey.questions.map((question, index) => (
              <SurveyQuestionCard
                key={question.id}
                question={question}
                index={index + 1}
                total={survey.questions.length}
                responses={survey.responses}
                onShowResponses={() => showView('responses')}
              />
            ))
          )
        ) : (
          <>
            <HStack>
              <SearchField
                label={copy.responses.searchLabel}
                placeholder={copy.responses.searchPlaceholder}
                value={list.filters.q}
                onChange={value => list.setFilter('q', value)}
              />
            </HStack>
            {responses.isPending ? (
              <LoadingState />
            ) : responses.error ? (
              <ErrorState error={responses.error} onRetry={() => void responses.refetch()} />
            ) : responses.data.results.length === 0 ? (
              <ListEmpty
                icon={ClipboardList}
                isFiltered={Boolean(list.filters.q)}
                empty={copy.responses.empty}
                noResults={copy.responses.noResults}
                onClear={() => list.setFilter('q', undefined)}
              />
            ) : (
              <>
                <SurveyResponseList
                  responses={responses.data.results}
                  questions={survey.questions}
                />
                <TableFooter
                  page={list.page}
                  pageSize={list.pageSize}
                  totalItems={responses.data.count}
                  onPageChange={list.setPage}
                />
              </>
            )}
          </>
        )}
      </VStack>
    </VStack>
  );
}
