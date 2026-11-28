import {useState, type FormEvent} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {Divider} from '@astryxdesign/core/Divider';
import {HStack} from '@astryxdesign/core/HStack';
import {StackItem} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {VStack} from '@astryxdesign/core/VStack';
import {Plus} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';
import {useResetOnOpen} from '@/shared/hooks/useResetOnOpen';
import {getErrorMessage} from '@/shared/utils/errorMessage';
import {useCreateTopic, useDeleteTopic, useRenameTopic} from '../api/queries';
import type {Topic} from '../model/types';
import {TopicRow} from './TopicRow';

export interface TopicsDialogProps {
  groupId: string;
  topics: readonly Topic[];
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/** Create, rename and delete the group's topics. */
export function TopicsDialog({groupId, topics, isOpen, onOpenChange}: TopicsDialogProps) {
  const copy = content.admin.topics;
  const createTopic = useCreateTopic(groupId);
  const renameTopic = useRenameTopic(groupId);
  const deleteTopic = useDeleteTopic(groupId);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  useResetOnOpen(isOpen, () => {
    setName('');
    setError(null);
  });

  const add = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(copy.nameRequired);
      return;
    }
    setError(null);
    try {
      await createTopic.mutateAsync(trimmed);
      setName('');
    } catch (cause) {
      setError(getErrorMessage(cause));
    }
  };

  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange} width={520} padding={0}>
      <DialogHeader title={copy.title} subtitle={copy.subtitle} onOpenChange={onOpenChange} />
      <VStack gap={4} padding={5}>
        <form noValidate onSubmit={add}>
          <HStack gap={2} vAlign="start">
            <StackItem size="fill">
              <TextInput
                label={copy.newLabel}
                isLabelHidden
                placeholder={copy.newPlaceholder}
                value={name}
                onChange={setName}
                status={error ? {type: 'error', message: error} : undefined}
              />
            </StackItem>
            <Button
              type="submit"
              variant="primary"
              label={copy.add}
              icon={<AppIcon icon={Plus} />}
              isLoading={createTopic.isPending}
            />
          </HStack>
        </form>
        <Divider />
        {topics.length === 0 ? (
          <Text color="secondary">{copy.empty}</Text>
        ) : (
          <VStack as="ul" gap={2}>
            {topics.map(topic => (
              <VStack as="li" key={topic.id}>
                <TopicRow
                  topic={topic}
                  onRename={newName => renameTopic.mutateAsync({topicId: topic.id, name: newName})}
                  onDelete={() => deleteTopic.mutateAsync(topic.id)}
                />
              </VStack>
            ))}
          </VStack>
        )}
      </VStack>
    </Dialog>
  );
}
