import {Link} from '@astryxdesign/core/Link';
import {content} from '@/content/vi';
import {brand} from '@/shared/config/brand';
import {cn} from '@/lib/cn';

const LOGO_HEIGHTS = {sm: 'h-7', md: 'h-9', lg: 'h-11'} as const;

export interface BrandLogoProps {
  size?: keyof typeof LOGO_HEIGHTS;
  /** White version for dark surfaces. */
  isOnDark?: boolean;
}

/** Full LearnSmart logo. Its alt text is the product name. */
export function BrandLogo({size = 'md', isOnDark = false}: BrandLogoProps) {
  const asset = isOnDark ? brand.logoOnDark : brand.logo;
  return (
    <img
      src={asset.src}
      width={asset.width}
      height={asset.height}
      alt={content.common.appName}
      className={cn('block w-auto', LOGO_HEIGHTS[size])}
    />
  );
}

/** Logo linking to a home page (named by the logo's alt text). */
export function BrandHomeLink({href, ...logo}: BrandLogoProps & {href: string}) {
  return (
    <Link href={href} display="block">
      <BrandLogo {...logo} />
    </Link>
  );
}

/** Square mark. Decorative: always shown next to the product name. */
export function BrandMark() {
  return (
    <img
      src={brand.mark.src}
      width={brand.mark.width}
      height={brand.mark.height}
      alt=""
      className="block size-8 shrink-0 rounded-md"
    />
  );
}
