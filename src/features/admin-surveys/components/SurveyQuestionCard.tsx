import {useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
import {formatDateTime} from '@/lib/format/date';
import {ErrorState, LoadingState} from '@/shared/components';
import {TableFooter} from '@/shared/components/data';
import {learnerContact} from '@/shared/utils/learnerContact';
import {useSurveyTextAnswers} from '../api/queries';
import type {SurveyQuestionResult} from '../model/types';

export interface SurveyQuestionCardProps {
  groupId: string;
  surveyId: string;
  question: SurveyQuestionResult;
  index: number;
  total: number;
  /** Members who submitted: the scale of every choice bar. */
  respondents: number;
}

const copy = content.surveys.question;
const {meta} = content.reports;
const PAGE_SIZE = 10;

/** One question's results: a bar per choice, or the (paged) text answers on demand. */
export function SurveyQuestionCard({
  groupId,
  surveyId,
  question,
  index,
  total,
  respondents,
}: SurveyQuestionCardProps) {
  return (
    <Card padding={6}>
      <VStack gap={5}>
        <VStack gap={1}>
          <Text type="supporting" color="secondary">
            {meta(
              copy.eyebrow(index, total),
              copy.kinds[question.kind],
              question.is_required ? copy.required : copy.optional,
            )}
          </Text>
          <Heading level={3}>{question.text}</Heading>
          <Text type="supporting" color="secondary">
            {copy.answered(question.answered, respondents)}
          </Text>
        </VStack>

        {question.kind === 'text' ? (
          <TextAnswers groupId={groupId} surveyId={surveyId} question={question} />
        ) : (
          <VStack as="ul" gap={4} aria-label={copy.optionsLabel(question.text)}>
            {question.choices.map(choice => (
              <VStack as="li" key={choice.id}>
                <ProgressBar
                  label={choice.text}
                  value={choice.count}
                  max={Math.max(respondents, 1)}
                  hasValueLabel
                  formatValueLabel={() => copy.optionValue(choice.count, choice.percent)}
                />
              </VStack>
            ))}
            {question.kind === 'multi' && (
              <Text type="supporting" color="secondary">
                {copy.multiNote}
              </Text>
            )}
          </VStack>
        )}
      </VStack>
    </Card>
  );
}

function TextAnswers({
  groupId,
  surveyId,
  question,
}: {
  groupId: string;
  surveyId: string;
  question: SurveyQuestionResult;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [page, setPage] = useState(1);
  const answers = useSurveyTextAnswers(
    groupId,
    surveyId,
    question.id,
    {page, pageSize: PAGE_SIZE},
    isOpen,
  );

  if (question.answered === 0) return <Text color="secondary">{copy.noAnswers}</Text>;
  return (
    <VStack gap={3}>
      <Button
        variant="secondary"
        size="sm"
        label={isOpen ? copy.hideAnswers : copy.showAnswers}
        onClick={() => setIsOpen(open => !open)}
      />
      {isOpen &&
        (answers.isPending ? (
          <LoadingState />
        ) : answers.error ? (
          <ErrorState error={answers.error} onRetry={() => void answers.refetch()} />
        ) : (
          <VStack gap={3}>
            <VStack as="ul" gap={4} aria-label={copy.answersLabel(question.text)}>
              {answers.data.results.map(answer => (
                <VStack as="li" key={`${answer.learner.id}:${answer.submitted_at}`} gap={0.5}>
                  <Text textWrap="pretty">{answer.text}</Text>
                  <Text type="supporting" color="secondary">
                    {meta(
                      answer.learner.full_name,
                      learnerContact(answer.learner),
                      copy.submittedAt(formatDateTime(answer.submitted_at)),
                    )}
                  </Text>
                </VStack>
              ))}
            </VStack>
            <TableFooter
              page={page}
              pageSize={PAGE_SIZE}
              totalItems={answers.data.count}
              onPageChange={setPage}
            />
          </VStack>
        ))}
    </VStack>
  );
}
