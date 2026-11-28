import {useState, type FormEvent} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {IconButton} from '@astryxdesign/core/IconButton';
import {StackItem} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Pencil, Trash2} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';
import {getErrorMessage} from '@/shared/utils/errorMessage';
import type {Topic} from '../model/types';

export interface TopicRowProps {
  topic: Topic;
  onRename: (name: string) => Promise<unknown>;
  onDelete: () => Promise<unknown>;
}

type Mode = 'view' | 'edit' | 'confirmDelete';

/** One topic: view, rename in place, or confirm deletion in place (no nested dialogs). */
export function TopicRow({topic, onRename, onDelete}: TopicRowProps) {
  const copy = content.admin.topics;
  const [mode, setMode] = useState<Mode>('view');
  const [name, setName] = useState(topic.name);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const run = async (action: () => Promise<unknown>) => {
    setIsBusy(true);
    setError(null);
    try {
      await action();
      setMode('view');
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setIsBusy(false);
    }
  };

  const saveName = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(copy.nameRequired);
      return;
    }
    if (trimmed === topic.name) {
      setMode('view');
      return;
    }
    void run(() => onRename(trimmed));
  };

  if (mode === 'edit') {
    return (
      <form noValidate onSubmit={saveName}>
        <HStack gap={2} vAlign="start">
          <StackItem size="fill">
            <TextInput
              label={copy.renameLabel}
              isLabelHidden
              value={name}
              onChange={setName}
              hasAutoFocus
              status={error ? {type: 'error', message: error} : undefined}
            />
          </StackItem>
          <Button
            variant="ghost"
            label={content.common.actions.cancel}
            onClick={() => {
              setName(topic.name);
              setError(null);
              setMode('view');
            }}
          />
          <Button type="submit" variant="primary" label={copy.save} isLoading={isBusy} />
        </HStack>
      </form>
    );
  }

  if (mode === 'confirmDelete') {
    return (
      <HStack gap={2} vAlign="center" wrap="wrap">
        <StackItem size="fill">
          <Text>{error ?? copy.confirmDelete(topic.name)}</Text>
        </StackItem>
        <Button
          variant="ghost"
          label={content.common.actions.cancel}
          onClick={() => setMode('view')}
        />
        <Button
          variant="destructive"
          label={content.common.actions.delete}
          isLoading={isBusy}
          onClick={() => void run(onDelete)}
        />
      </HStack>
    );
  }

  return (
    <HStack gap={2} vAlign="center">
      <StackItem size="fill">
        <Text weight="medium">{topic.name}</Text>
      </StackItem>
      <IconButton
        variant="ghost"
        label={copy.rename(topic.name)}
        icon={<AppIcon icon={Pencil} />}
        onClick={() => setMode('edit')}
      />
      <IconButton
        variant="ghost"
        label={copy.delete(topic.name)}
        icon={<AppIcon icon={Trash2} />}
        onClick={() => setMode('confirmDelete')}
      />
    </HStack>
  );
}
