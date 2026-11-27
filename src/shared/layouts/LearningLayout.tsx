import {useEffect, type ReactNode} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Drawer} from '@astryxdesign/core/Drawer';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {Layout, LayoutContent, LayoutPanel} from '@astryxdesign/core/Layout';
import {ListTree} from 'lucide-react';
import {useLocation} from 'react-router';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components/AppIcon';
import {useDisclosure} from '@/shared/hooks/useDisclosure';

export interface LearningLayoutProps {
  /** Course table of contents (modules → lessons). */
  toc: ReactNode;
  /** Lesson viewer and its header. */
  children: ReactNode;
}

const DESKTOP = '(min-width: 1024px)';

/**
 * Lesson page frame. Desktop: table of contents in a side panel. Smaller screens: the
 * contents open in a drawer from a "Mục lục" button (closed again on navigation).
 */
export function LearningLayout({toc, children}: LearningLayoutProps) {
  const copy = content.learner.lesson;
  const isDesktop = useMediaQuery(DESKTOP);
  const tocDrawer = useDisclosure();
  const {pathname} = useLocation();
  const {close} = tocDrawer;

  useEffect(() => close(), [pathname, close]);

  return (
    <Layout
      height="fill"
      start={
        isDesktop ? (
          <LayoutPanel width={360} hasDivider label={copy.tocLabel}>
            {toc}
          </LayoutPanel>
        ) : undefined
      }
      content={
        <LayoutContent label={copy.contentLabel}>
          {!isDesktop && (
            <>
              <Button
                variant="secondary"
                label={copy.openToc}
                icon={<AppIcon icon={ListTree} />}
                onClick={tocDrawer.open}
                className="mx-4 mt-4 self-start sm:mx-6"
              />
              <Drawer
                isOpen={tocDrawer.isOpen}
                onOpenChange={tocDrawer.setIsOpen}
                label={copy.tocLabel}
                side="start"
                width={360}
                padding={0}
              >
                {toc}
              </Drawer>
            </>
          )}
          {children}
        </LayoutContent>
      }
    />
  );
}
