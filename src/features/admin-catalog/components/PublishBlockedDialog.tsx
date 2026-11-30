import {Button} from '@astryxdesign/core/Button';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {HStack} from '@astryxdesign/core/HStack';
import {List, ListItem} from '@astryxdesign/core/List';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {content} from '@/content/vi';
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
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange} width={560} padding={0}>
      <DialogHeader title={copy.blockedTitle} onOpenChange={onOpenChange} />
      <VStack gap={3} padding={5}>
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
      <HStack hAlign="end" padding={5} className="border-t border-border">
        <Button
          variant="primary"
          label={content.common.actions.close}
          onClick={() => onOpenChange(false)}
        />
      </HStack>
    </Dialog>
  );
}
