import {useEffect, useState, type ReactNode} from 'react';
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

export interface LearningLayoutProps {
  /** Course table of contents (modules → lessons). */
  toc: ReactNode;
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

/**
 * Lesson page frame. A header row (contents toggle, lesson heading, actions) above a stage
 * that takes the rest of the screen for the player, and an optional footer pinned below both.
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
        isDesktop ? (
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
        <LayoutContent label={copy.contentLabel}>
          <VStack gap={4} className="h-full">
            <HStack gap={3} vAlign="center" wrap="wrap">
              <IconButton
                variant="ghost"
                label={isTocOpen ? copy.hideToc : copy.showToc}
                tooltip={isTocOpen ? copy.hideToc : copy.showToc}
                icon={<AppIcon icon={Menu} />}
                onClick={toggleToc}
              />
              <StackItem size="fill" className="min-w-0 basis-64">
                {header}
              </StackItem>
              {actions}
            </HStack>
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
          {!isDesktop && (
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
