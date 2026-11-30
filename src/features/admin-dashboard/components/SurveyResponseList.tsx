import {Item} from '@astryxdesign/core/Item';
import {List} from '@astryxdesign/core/List';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
import {answerText, type SurveyQuestion} from '@/features/learner';
import {formatDateTime} from '@/lib/format/date';
import type {SurveyResponseItem} from '../model/types';

export interface SurveyResponseListProps {
  responses: SurveyResponseItem[];
  /** The survey's questions, to show each answer under its prompt. */
  questions: readonly Pick<SurveyQuestion, 'id' | 'kind' | 'prompt' | 'options'>[];
}

const copy = content.reports.surveyResults.responses;
const {meta, numbered} = content.reports;

/** Every response in full: who, when, then each question with the answer. */
export function SurveyResponseList({responses, questions}: SurveyResponseListProps) {
  return (
    <List hasDividers aria-label={copy.listLabel}>
      {responses.map(response => (
        <Item
          key={response.learner.id}
          as="li"
          align="start"
          label={response.learner.full_name}
          description={
            <VStack gap={4}>
              <Text type="supporting" color="secondary">
                {meta(
                  response.learner.email,
                  copy.submittedAt(formatDateTime(response.submitted_at)),
                )}
              </Text>
              <VStack as="ol" gap={3}>
                {questions.map((question, index) => {
                  const answer = answerText(question, response.answers);
                  return (
                    <VStack as="li" key={question.id} gap={0.5}>
                      <Text type="supporting" weight="semibold">
                        {numbered(index + 1, question.prompt)}
                      </Text>
                      <Text color={answer ? 'primary' : 'secondary'} textWrap="pretty">
                        {answer ?? copy.noAnswer}
                      </Text>
                    </VStack>
                  );
                })}
              </VStack>
            </VStack>
          }
        />
      ))}
    </List>
  );
}
