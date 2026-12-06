import {
  groupCoverOrDefault,
  groupCoverThumbUrl,
  groupCoverUrl,
  presetOfCover,
  type GroupCoverPreset,
} from '@/shared/config/groupCovers';

/** What the edit dialog does with the cover on save. */
export type CoverChoice =
  | {kind: 'keep'}
  | {kind: 'preset'; preset: GroupCoverPreset}
  | {kind: 'file'; file: File}
  | {kind: 'default'};

export const COVER_SOURCES = ['preset', 'upload'] as const;
export type CoverSource = (typeof COVER_SOURCES)[number];

/** Preview of the cover after saving; a preset shows its small thumbnail. */
export function coverPreviewUrl(
  choice: CoverChoice,
  current: string | null,
  fileUrl: string | null,
): string {
  switch (choice.kind) {
    case 'file':
      return fileUrl ?? groupCoverOrDefault(current);
    case 'preset':
      return groupCoverThumbUrl(choice.preset);
    case 'default':
      return groupCoverOrDefault(null);
    case 'keep':
      return groupCoverOrDefault(current);
  }
}

/** Whether the group ends up with the default cover. */
export const endsWithDefaultCover = (choice: CoverChoice, current: string | null) =>
  choice.kind === 'default' || (choice.kind === 'keep' && !current);

/** The preset shown as picked: the one chosen, or the one the group already uses. */
export function pickedPreset(choice: CoverChoice, current: string | null) {
  if (choice.kind === 'preset') return choice.preset;
  return choice.kind === 'keep' ? presetOfCover(current) : undefined;
}

/**
 * A preset ships with the app, so it is sent like any uploaded image (same cover endpoint,
 * no extra API): fetch it and upload it as a file.
 */
export async function presetCoverFile(preset: GroupCoverPreset): Promise<File> {
  const response = await fetch(groupCoverUrl(preset));
  if (!response.ok) throw new Error(`Cover preset ${preset}: HTTP ${response.status}`);
  const blob = await response.blob();
  return new File([blob], `${preset}.webp`, {type: blob.type || 'image/webp'});
}
