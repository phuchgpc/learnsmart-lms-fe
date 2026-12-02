import {useId} from 'react';
import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {ClipboardList} from 'lucide-react';
import {useParams} from 'react-router';
import {paths} from '@/app/router/paths';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {useCurrentGroup} from '@/features/admin-groups/hooks/useCurrentGroup';
import {hasErrorCode} from '@/lib/api/errors';
import {
  BackLink,
  ErrorState,
  LoadingState,
  NotFoundState,
  SectionHeader,
  StateMessage,
} from '@/shared/components';
import {useSurvey} from '../api/queries';
import {SurveyQuestionCard} from '../components/SurveyQuestionCard';

const copy = content.surveys.results;

/** One survey of the group: answers summed per question; text answers on demand. */
export default function GroupSurveyResultsPage() {
  const group = useCurrentGroup();
  const {surveyId = ''} = useParams();
  const headingId = useId();
  const survey = useSurvey(group.id, surveyId);
  usePageTitle(survey.data && content.reports.meta(survey.data.title, group.name));
  const backHref = paths.admin.groupSurveys(group.id);

  if (survey.isPending) return <LoadingState />;
  if (hasErrorCode(survey.error, 'survey_not_found')) {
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
  if (survey.error) {
    return (
      <ErrorState error={survey.error} headingLevel={2} onRetry={() => void survey.refetch()} />
    );
  }

  const {data} = survey;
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
            title={data.title}
            meta={content.reports.meta(
              data.course.title,
              copy.respondents(data.respondents, data.members),
            )}
          />
        </VStack>
        <Text type="supporting" color="secondary">
          {copy.notAnonymous}
        </Text>
      </VStack>

      {data.respondents === 0 ? (
        <StateMessage
          icon={ClipboardList}
          headingLevel={3}
          title={copy.noResponses.title}
          description={copy.noResponses.description}
        />
      ) : (
        data.questions.map((question, index) => (
          <SurveyQuestionCard
            key={question.id}
            groupId={group.id}
            surveyId={data.id}
            question={question}
            index={index + 1}
            total={data.questions.length}
            respondents={data.respondents}
          />
        ))
      )}
    </VStack>
  );
}
