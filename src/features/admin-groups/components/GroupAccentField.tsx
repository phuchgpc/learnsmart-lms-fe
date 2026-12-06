import {useId} from 'react';
import {Badge} from '@astryxdesign/core/Badge';
import {HStack} from '@astryxdesign/core/HStack';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {StackItem} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {VStack} from '@astryxdesign/core/VStack';
import {Check} from 'lucide-react';
import {content} from '@/content/vi';
import {ACCENT_PRESETS, AccentScope} from '@/features/accent';
import {cn} from '@/lib/cn';
import {deriveAccent, inkIsBlack, isPale, LS_ORANGE, normalizeHex} from '@/lib/color/accent';
import {AppIcon, ColorSwatch} from '@/shared/components';

const copy = content.admin.group.edit.accent;

/** Longest thing worth typing: `#rrggbb`. */
const MAX_HEX_LENGTH = 7;
const PREVIEW_PROGRESS = 60;

export interface GroupAccentFieldProps {
  /** The HEX as typed or picked; empty = the LearnSmart default (orange). */
  value: string;
  onChange: (value: string) => void;
  /** Validation message from the form. */
  error?: string;
  isDisabled?: boolean;
}

/**
 * The group's accent color: a row of popular colors, a box to type any HEX (with its color
 * beside it) and a small preview of the app wearing it. Empty / orange = the default.
 */
export function GroupAccentField({value, onChange, error, isDisabled}: GroupAccentFieldProps) {
  const radioName = useId();
  const hex = value.trim() === '' ? LS_ORANGE : normalizeHex(value);
  const preset = ACCENT_PRESETS.find(option => option.hex === hex);
  const selection = preset ? copy.selected(copy.presets[preset.key]) : null;

  const status = error
    ? {type: 'error' as const, message: error}
    : hex && isPale(hex)
      ? {type: 'warning' as const, message: copy.pale}
      : undefined;

  return (
    <VStack gap={3}>
      <VStack gap={1}>
        <Text type="label">{copy.label}</Text>
        <Text type="supporting" color="secondary">
          {copy.hint}
        </Text>
      </VStack>

      <HStack role="radiogroup" aria-label={copy.presetsLabel} gap={3} wrap="wrap">
        {ACCENT_PRESETS.map(option => (
          <label
            key={option.key}
            className={cn(
              'relative inline-flex size-9 items-center justify-center',
              isDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
            )}
          >
            <input
              type="radio"
              name={radioName}
              value={option.hex}
              checked={preset?.key === option.key}
              onChange={() => onChange(option.hex === LS_ORANGE ? '' : option.hex)}
              disabled={isDisabled}
              aria-label={copy.presets[option.key]}
              className="peer sr-only"
            />
            <ColorSwatch
              color={option.hex}
              className="size-9 rounded-full peer-checked:outline-2 peer-checked:outline-offset-2 peer-checked:outline-black peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-black"
            />
            <AppIcon
              icon={Check}
              size="sm"
              className={cn(
                'pointer-events-none absolute opacity-0 transition-opacity peer-checked:opacity-100',
                inkIsBlack(deriveAccent(option.hex).ink) ? 'text-black' : 'text-white',
              )}
            />
          </label>
        ))}
      </HStack>

      <TextInput
        label={copy.customLabel}
        value={value}
        onChange={next => onChange(next.slice(0, MAX_HEX_LENGTH))}
        placeholder={copy.hexPlaceholder}
        description={selection ?? (hex ? copy.selectedCustom(hex.toUpperCase()) : copy.hexHint)}
        startIcon={<ColorSwatch color={hex} size="sm" />}
        status={status}
        isDisabled={isDisabled}
        autoComplete="off"
        hasSpellCheck={false}
        width={240}
      />

      <VStack gap={2}>
        <Text type="supporting" color="secondary">
          {copy.previewLabel}
        </Text>
        <AccentScope
          color={hex ?? LS_ORANGE}
          className={cn('rounded-lg border border-border p-3', !hex && 'opacity-50')}
        >
          <HStack gap={3} vAlign="center">
            <Badge variant="brand" label={copy.previewBadge} />
            <StackItem size="fill">
              <ProgressBar label={copy.previewProgress} isLabelHidden value={PREVIEW_PROGRESS} />
            </StackItem>
          </HStack>
        </AccentScope>
      </VStack>
    </VStack>
  );
}
