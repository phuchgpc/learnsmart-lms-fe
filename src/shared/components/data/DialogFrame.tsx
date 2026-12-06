import type {ReactNode} from 'react';
import {Dialog, DialogHeader, type DialogProps} from '@astryxdesign/core/Dialog';
import {HStack} from '@astryxdesign/core/HStack';
import {Layout, LayoutContent, LayoutFooter} from '@astryxdesign/core/Layout';

export interface DialogFrameProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Buttons at the bottom, end-aligned, above a divider. */
  footer?: ReactNode;
  width?: number;
  purpose?: DialogProps['purpose'];
  children: ReactNode;
}

/**
 * Every app dialog: Astryx's frame — header (title, subtitle, close), scrolling body, footer.
 * The Dialog keeps its themed padding and the Layout slots inset from it, so header, body
 * and footer line up (Dialog padding={0} with a bare DialogHeader leaves the title flush
 * against the edges).
 */
export function DialogFrame({
  isOpen,
  onOpenChange,
  title,
  subtitle,
  footer,
  width,
  purpose,
  children,
}: DialogFrameProps) {
  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange} width={width} purpose={purpose}>
      <Layout
        header={<DialogHeader title={title} subtitle={subtitle} onOpenChange={onOpenChange} />}
        content={<LayoutContent>{children}</LayoutContent>}
        footer={
          footer ? (
            <LayoutFooter hasDivider>
              <HStack gap={2} hAlign="end" wrap="wrap">
                {footer}
              </HStack>
            </LayoutFooter>
          ) : undefined
        }
      />
    </Dialog>
  );
}
