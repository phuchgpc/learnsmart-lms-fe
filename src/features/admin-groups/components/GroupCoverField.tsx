import {Button} from '@astryxdesign/core/Button';
import {FileInput} from '@astryxdesign/core/FileInput';
import {RadioList, RadioListItem} from '@astryxdesign/core/RadioList';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {ImageOff} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon, CoverImage} from '@/shared/components';
import {
  GROUP_COVER_PRESETS,
  groupCoverThumbUrl,
  type GroupCoverPreset,
} from '@/shared/config/groupCovers';
import {COVER_SOURCES, type CoverChoice, type CoverSource} from '../model/cover';
import {GROUP_COVER_RULES} from '../model/types';

const copy = content.admin.group.edit;
const PRESET_NAMES: Record<GroupCoverPreset, string> = copy.presets;

export interface GroupCoverFieldProps {
  /** Preview of the cover after saving. */
  previewUrl: string;
  isDefault: boolean;
  source: CoverSource;
  onSourceChange: (source: CoverSource) => void;
  /** Preset shown as selected, if any. */
  pickedPreset: GroupCoverPreset | undefined;
  file: File | null;
  onChange: (choice: CoverChoice) => void;
  isDisabled?: boolean;
}

/** Group cover: preview, then pick a preset or upload an image; or fall back to the default. */
export function GroupCoverField({
  previewUrl,
  isDefault,
  source,
  onSourceChange,
  pickedPreset,
  file,
  onChange,
  isDisabled,
}: GroupCoverFieldProps) {
  return (
    <VStack gap={3}>
      <VStack gap={2}>
        <Text type="label">{copy.cover}</Text>
        <CoverImage src={previewUrl} />
        {isDefault && (
          <Text type="supporting" color="secondary">
            {copy.defaultCover}
          </Text>
        )}
      </VStack>

      <SegmentedControl
        label={copy.coverSource.label}
        value={source}
        onChange={value => onSourceChange(value as CoverSource)}
        isDisabled={isDisabled}
      >
        {COVER_SOURCES.map(option => (
          <SegmentedControlItem key={option} value={option} label={copy.coverSource[option]} />
        ))}
      </SegmentedControl>

      {source === 'preset' ? (
        <RadioList
          label={copy.presetsLabel}
          isLabelHidden
          value={pickedPreset ?? ''}
          onChange={value => onChange({kind: 'preset', preset: value as GroupCoverPreset})}
          isDisabled={isDisabled}
          controlClassName="grid grid-cols-2 gap-3 sm:grid-cols-3"
        >
          {GROUP_COVER_PRESETS.map(preset => (
            <RadioListItem
              key={preset}
              value={preset}
              label={PRESET_NAMES[preset]}
              align="start"
              description={
                <img
                  src={groupCoverThumbUrl(preset)}
                  alt=""
                  loading="lazy"
                  className="mt-1 block aspect-video w-full rounded-md object-cover"
                />
              }
            />
          ))}
        </RadioList>
      ) : (
        <FileInput
          label={copy.coverSource.upload}
          isLabelHidden
          description={copy.coverHint}
          accept={GROUP_COVER_RULES.accept.join(',')}
          maxSize={GROUP_COVER_RULES.maxBytes}
          value={file}
          onChange={files => {
            const picked = Array.isArray(files) ? (files[0] ?? null) : files;
            onChange(picked ? {kind: 'file', file: picked} : {kind: 'keep'});
          }}
          isDisabled={isDisabled}
        />
      )}

      {!isDefault && (
        <Button
          variant="ghost"
          label={copy.removeCover}
          icon={<AppIcon icon={ImageOff} />}
          onClick={() => onChange({kind: 'default'})}
          isDisabled={isDisabled}
          className="self-start"
        />
      )}
    </VStack>
  );
}
