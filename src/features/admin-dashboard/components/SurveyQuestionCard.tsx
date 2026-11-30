import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
import {formatPercent} from '@/lib/format/number';
import {share} from '../model/stats';
import type {SurveyQuestionResult} from '../model/types';

export interface SurveyQuestionCardProps {
  question: SurveyQuestionResult;
  index: number;
  total: number;
  /** Responses to the survey: the scale of every option bar. */
  responses: number;
  onShowResponses: () => void;
}

const copy = content.reports.surveyResults.question;
const {meta} = content.reports;

/** One question's results: a bar per option (count and share), or the newest text answers. */
export function SurveyQuestionCard({
  question,
  index,
  total,
  responses,
  onShowResponses,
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
          <Heading level={3}>{question.prompt}</Heading>
          <Text type="supporting" color="secondary">
            {copy.answered(question.answered, responses)}
          </Text>
        </VStack>

        {question.kind === 'text' ? (
          <VStack gap={3}>
            <Text weight="semibold">{copy.latestTexts}</Text>
            {question.latest_texts.length ? (
              <VStack as="ul" gap={3}>
                {question.latest_texts.map((text, textIndex) => (
                  <VStack as="li" key={textIndex}>
                    <Text textWrap="pretty">{text}</Text>
                  </VStack>
                ))}
              </VStack>
            ) : (
              <Text color="secondary">{copy.noTexts}</Text>
            )}
            {question.answered > question.latest_texts.length && (
              <Button variant="secondary" size="sm" label={copy.seeAll} onClick={onShowResponses} />
            )}
          </VStack>
        ) : (
          <VStack as="ul" gap={4} aria-label={copy.optionsLabel(question.prompt)}>
            {question.options.map(option => (
              <VStack as="li" key={option.id}>
                <ProgressBar
                  label={option.label}
                  value={option.count}
                  max={Math.max(responses, 1)}
                  hasValueLabel
                  formatValueLabel={() =>
                    copy.optionValue(option.count, formatPercent(share(option.count, responses)))
                  }
                />
              </VStack>
            ))}
            {question.kind === 'multiple' && (
              <Text type="supporting" color="secondary">
                {copy.multipleNote}
              </Text>
            )}
          </VStack>
        )}
      </VStack>
    </Card>
  );
}
