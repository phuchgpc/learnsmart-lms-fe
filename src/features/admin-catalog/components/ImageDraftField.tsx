import {Button} from '@astryxdesign/core/Button';
import {FileInput} from '@astryxdesign/core/FileInput';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {Trash2, type LucideIcon} from 'lucide-react';
import {AppIcon, CoverImage} from '@/shared/components';
import type {ImageDraft} from '../hooks/useImageDraft';
import {CATALOG_IMAGE_RULES} from '../model/types';

export interface ImageDraftFieldProps {
  draft: ImageDraft;
  label: string;
  hint: string;
  removeLabel: string;
  fallbackIcon: LucideIcon;
}

/** Preview + picker + "remove" for a course thumbnail or a learning path cover. */
export function ImageDraftField({
  draft,
  label,
  hint,
  removeLabel,
  fallbackIcon,
}: ImageDraftFieldProps) {
  return (
    <VStack gap={2}>
      <Text type="label">{label}</Text>
      <CoverImage src={draft.shownUrl} fallbackIcon={fallbackIcon} />
      <FileInput
        label={label}
        isLabelHidden
        description={hint}
        accept={CATALOG_IMAGE_RULES.accept.join(',')}
        maxSize={CATALOG_IMAGE_RULES.maxBytes}
        value={draft.file}
        onChange={files => draft.choose(Array.isArray(files) ? (files[0] ?? null) : files)}
      />
      {draft.shownUrl && !draft.file && (
        <Button
          variant="ghost"
          label={removeLabel}
          icon={<AppIcon icon={Trash2} />}
          onClick={draft.remove}
          className="self-start"
        />
      )}
    </VStack>
  );
}
