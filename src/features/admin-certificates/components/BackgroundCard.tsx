import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {FileInput} from '@astryxdesign/core/FileInput';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {VStack} from '@astryxdesign/core/VStack';
import {Download} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';
import type {BackgroundDraft} from '../hooks/useBackgroundDraft';
import {BACKGROUND_RULES} from '../model/types';

const copy = content.certificates.editor;

export interface BackgroundCardProps {
  draft: BackgroundDraft;
  isDisabled: boolean;
  /** Save the current background (e.g. to hand it to a designer). */
  onDownloadCurrent: () => void;
}

/** The template's background: download the current one, pick a new one. */
export function BackgroundCard({draft, isDisabled, onDownloadCurrent}: BackgroundCardProps) {
  return (
    <Card padding={4}>
      <VStack gap={4}>
        <HStack gap={2} hAlign="between" vAlign="center" wrap="wrap">
          <Heading level={3} weight="semibold">
            {copy.backgroundTitle}
          </Heading>
          <Button
            variant="ghost"
            size="sm"
            label={copy.downloadBackground}
            icon={<AppIcon icon={Download} />}
            onClick={onDownloadCurrent}
          />
        </HStack>
        <FileInput
          label={copy.background}
          description={copy.backgroundHint}
          mode="dropzone"
          accept={BACKGROUND_RULES.accept.join(',')}
          value={draft.picked}
          onChange={files => void draft.choose(files)}
          isDisabled={isDisabled}
          status={draft.error ? {type: 'error', message: draft.error} : undefined}
        />
      </VStack>
    </Card>
  );
}
