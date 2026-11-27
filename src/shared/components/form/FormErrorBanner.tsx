import {Banner} from '@astryxdesign/core/Banner';

export interface FormErrorBannerProps {
  message: string | null;
}

/** Form-level error (not tied to one field). Renders nothing without a message. */
export function FormErrorBanner({message}: FormErrorBannerProps) {
  if (!message) return null;
  return <Banner status="error" title={message} collapsible={false} />;
}
