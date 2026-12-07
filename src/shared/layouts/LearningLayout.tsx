import {useEffect, useState, type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {Center} from '@astryxdesign/core/Center';
import {Drawer} from '@astryxdesign/core/Drawer';
import {HStack} from '@astryxdesign/core/HStack';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Layout, LayoutContent, LayoutFooter, LayoutPanel} from '@astryxdesign/core/Layout';
import {ResizeHandle, useResizable} from '@astryxdesign/core/Resizable';
import {StackItem} from '@astryxdesign/core/Stack';
import {VStack} from '@astryxdesign/core/VStack';
import {Menu} from 'lucide-react';
import {useLocation} from 'react-router';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components/AppIcon';
import {useDisclosure} from '@/shared/hooks/useDisclosure';
import {useTopBarSlots} from './topBarSlot';

export interface LearningLayoutProps {
  /** Course table of contents (modules → lessons); without it, no side panel and no toggle. */
  toc?: ReactNode;
  /** Lesson heading (holds the page's h1), next to the contents toggle. */
  header: ReactNode;
  /** End of the header row. */
  actions?: ReactNode;
  /** Pinned to the bottom of the screen, edge to edge, no padding — the "next lesson" button. */
  footer?: ReactNode;
  /**
   * `media` (default): the player sits in a `media-stage` that fills the rest of the screen
   * (from 768px). `document`: a readable column that scrolls (surveys).
   */
  stage?: 'media' | 'document';
  children: ReactNode;
}

const DESKTOP = '(min-width: 1024px)';
/** Where the app's top bar shows its center (below it, the center folds into a drawer). */
const WIDE = '(min-width: 768px)';

/**
 * Lesson page frame: a stage that takes the rest of the screen for the player, and an optional
 * footer pinned below it. The contents toggle sits at the left edge of the app's top bar (before
 * "Back"); the lesson heading and actions sit in the middle of the bar from 768px, so the player
 * gets the whole height (on phones, where the bar folds its middle away, they stay above the
 * player). No `toc` (a one-lesson course): no contents, no toggle.
 * Desktop: the contents are a side panel, closed on arrival — the hamburger slides it open and
 * closed, its edge drags to resize, and the width is remembered. Smaller screens: the hamburger opens the contents
 * in a drawer (closed again on navigation).
 */
export function LearningLayout({
  toc,
  header,
  actions,
  footer,
  stage = 'media',
  children,
}: LearningLayoutProps) {
  const copy = content.learner.lesson;
  const isDesktop = useMediaQuery(DESKTOP);
  const slots = useTopBarSlots();
  const isWide = useMediaQuery(WIDE);
  const headerTarget = isWide ? slots.center : null;
  const hasToc = toc != null;
  // The contents start closed each time a lesson is opened (the lesson gets the room); the
  // width the learner dragged it to is still remembered. Opening it stays open while they move
  // between lessons.
  const [isTocCollapsed, setIsTocCollapsed] = useState(true);
  const panel = useResizable({
    defaultSize: 360,
    minSize: 280,
    maxSize: 480,
    collapsible: true,
    autoSaveId: 'learnsmart.lesson-toc',
    isCollapsed: isTocCollapsed,
    onCollapseChange: setIsTocCollapsed,
  });
  const drawer = useDisclosure();
  const {pathname} = useLocation();
  const {close} = drawer;

  useEffect(() => close(), [pathname, close]);

  const isTocOpen = isDesktop ? !panel.isCollapsed : drawer.isOpen;
  const toggleToc = () => {
    if (!isDesktop) drawer.toggle();
    else if (panel.isCollapsed) panel.expand();
    else panel.collapse();
  };

  const tocToggle = hasToc && (
    <IconButton
      variant="ghost"
      label={isTocOpen ? copy.hideToc : copy.showToc}
      tooltip={isTocOpen ? copy.hideToc : copy.showToc}
      icon={<AppIcon icon={Menu} />}
      onClick={toggleToc}
    />
  );
  // Without a top bar to hold it (not under the learner layout), the toggle joins the header row.
  const inlineToggle = slots.start ? null : tocToggle;

  const headerRow = (
    <HStack
      gap={3}
      vAlign="center"
      hAlign={headerTarget ? 'center' : undefined}
      wrap={headerTarget ? 'nowrap' : 'wrap'}
      // Inline above an edge-to-edge player (phones), the row keeps its own inset.
      className={headerTarget || stage !== 'media' ? 'min-w-0' : 'min-w-0 px-4 pt-4'}
    >
      {inlineToggle}
      <StackItem
        size={headerTarget ? undefined : 'fill'}
        className={headerTarget ? 'max-w-xl min-w-0' : 'min-w-0 basis-64'}
      >
        {header}
      </StackItem>
      {actions}
    </HStack>
  );

  return (
    <Layout
      height="fill"
      footer={
        footer && (
          <LayoutFooter hasDivider padding={0}>
            {footer}
          </LayoutFooter>
        )
      }
      start={
        hasToc && isDesktop ? (
          <>
            <LayoutPanel resizable={panel} padding={0} label={copy.tocLabel}>
              {toc}
            </LayoutPanel>
            <ResizeHandle
              direction="horizontal"
              hasDivider
              isAlwaysVisible={false}
              resizable={panel}
              label={copy.resizeToc}
            />
          </>
        ) : undefined
      }
      content={
        // The player runs edge to edge (no padding); a survey keeps the usual padding.
        <LayoutContent label={copy.contentLabel} padding={stage === 'media' ? 0 : undefined}>
          <VStack gap={4} className="h-full">
            {slots.start && tocToggle && createPortal(tocToggle, slots.start)}
            {headerTarget ? createPortal(headerRow, headerTarget) : headerRow}
            {stage === 'media' ? (
              <StackItem size="fill" className="md:media-stage md:min-h-72">
                <Center axis="horizontal">{children}</Center>
              </StackItem>
            ) : (
              <VStack width="100%" maxWidth={720} className="mx-auto pb-8">
                {children}
              </VStack>
            )}
          </VStack>
          {hasToc && !isDesktop && (
            <Drawer
              isOpen={drawer.isOpen}
              onOpenChange={drawer.setIsOpen}
              label={copy.tocLabel}
              side="start"
              width={360}
              padding={0}
            >
              {toc}
            </Drawer>
          )}
        </LayoutContent>
      }
    />
  );
}
