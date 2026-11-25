import type {AnchorHTMLAttributes, Ref} from 'react';
import {Link} from 'react-router';

type RouterLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  /** Astryx passes `to={href}` to custom link components. */
  to?: string;
  ref?: Ref<HTMLAnchorElement>;
};

const EXTERNAL = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i;

/**
 * Link component for Astryx's LinkProvider: internal destinations navigate client-side
 * through React Router; external ones (http:, mailto:, //…) stay plain anchors.
 */
export function RouterLink({to, href, ref, children, ...rest}: RouterLinkProps) {
  const destination = to ?? href ?? '';
  if (EXTERNAL.test(destination)) {
    return (
      <a ref={ref} href={destination} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <Link ref={ref} to={destination} {...rest}>
      {children}
    </Link>
  );
}
