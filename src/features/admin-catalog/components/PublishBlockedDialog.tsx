import {Button} from '@astryxdesign/core/Button';
import {List, ListItem} from '@astryxdesign/core/List';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
import {DialogFrame} from '@/shared/components/data';
import type {CourseIssue} from '../model/readiness';
import {LessonIssueBadge} from './LessonIssueBadge';

const copy = content.catalog.publish;

export interface PublishBlockedDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  issues: CourseIssue[];
}

/** What stands between a draft and publishing: no lessons, or lessons not ready yet. */
export function PublishBlockedDialog({isOpen, onOpenChange, issues}: PublishBlockedDialogProps) {
  return (
    <DialogFrame
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={copy.blockedTitle}
      width={560}
      footer={
        <Button
          variant="primary"
          label={content.common.actions.close}
          onClick={() => onOpenChange(false)}
        />
      }
    >
      <VStack gap={3}>
        {issues.length === 0 ? (
          <Text>{copy.noLessons}</Text>
        ) : (
          <>
            <Text>{copy.blockedDescription}</Text>
            <List hasDividers density="compact" edge="flush">
              {issues.map(({lesson, moduleTitle, issue}) => (
                <ListItem
                  key={lesson.id}
                  label={lesson.title}
                  description={moduleTitle}
                  endContent={<LessonIssueBadge issue={issue} />}
                />
              ))}
            </List>
          </>
        )}
      </VStack>
    </DialogFrame>
  );
}
