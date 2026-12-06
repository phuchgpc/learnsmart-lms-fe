/**
 * Group (class) cover images shipped with the app: public/image/class-image, WebP 1920 px
 * wide, with 480 px thumbnails in thumb/. A group admin picks one of them or uploads their
 * own; a group without a cover (and the learner dashboard's "all groups" view) shows the
 * default.
 */
export const GROUP_COVER_PRESETS = [
  'orange-glass-curves',
  'light-flares',
  'blue-particle-waves',
  'dark-hexagon-wave',
  'green-light-beam',
  'teal-waves',
  'water-splash',
  'blue-gouache-clouds',
  'light-blue-gradient',
  'sunlit-leaves',
  'green-watercolor',
] as const;

export type GroupCoverPreset = (typeof GROUP_COVER_PRESETS)[number];

export const DEFAULT_GROUP_COVER: GroupCoverPreset = 'orange-glass-curves';

export const groupCoverUrl = (preset: GroupCoverPreset) => `/image/class-image/${preset}.webp`;

export const groupCoverThumbUrl = (preset: GroupCoverPreset) =>
  `/image/class-image/thumb/${preset}.webp`;

/** The group's cover, or the default one. */
export const groupCoverOrDefault = (url: string | null | undefined) =>
  url ?? groupCoverUrl(DEFAULT_GROUP_COVER);

/** The preset a cover URL points at, if any (seed covers; uploads are copies elsewhere). */
export const presetOfCover = (url: string | null | undefined): GroupCoverPreset | undefined =>
  GROUP_COVER_PRESETS.find(preset => url === groupCoverUrl(preset));
