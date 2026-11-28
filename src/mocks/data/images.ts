/**
 * Demo photos for mock data, served from /public/image as WebP (stand-ins for the backend's
 * R2 URLs). Covers are 1600px wide (heroes, group cards); thumbnails 960px (course cards).
 */
export type DemoImage =
  | 'customer-consultation'
  | 'hands-together'
  | 'manager-presentation'
  | 'office-meeting'
  | 'team-celebration'
  | 'team-cheering'
  | 'team-fist-bump'
  | 'team-planning'
  | 'team-portrait';

export const coverImage = (name: DemoImage) => `/image/${name}.webp`;

export const thumbnailImage = (name: DemoImage) => `/image/thumb/${name}.webp`;
