import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {TopNavItem} from '@astryxdesign/core/TopNav';
import {BookOpen, ChevronRight, Route, Shapes, type LucideIcon} from 'lucide-react';
import {content} from '@/content/vi';
import {AppIcon} from '@/shared/components';
import type {TopBarCrumb, TopBarCrumbKind} from './topBarCrumbs';

/** Same icons as the rest of the app: my courses (learner nav), learning paths and courses (admin nav). */
const ICONS: Record<TopBarCrumbKind, LucideIcon> = {
  home: Shapes,
  learningPath: Route,
  course: BookOpen,
};

/**
 * A page's breadcrumb in the top bar: each step is a nav button with its icon, like the main
 * navigation it replaces; the last one — the page you are on — is the selected one.
 */
export function TopBarBreadcrumbs({crumbs}: {crumbs: readonly TopBarCrumb[]}) {
  return (
    <HStack as="nav" aria-label={content.learner.course.breadcrumbLabel}>
      <HStack as="ol" gap={1} vAlign="center">
        {crumbs.map((crumb, index) => (
          <HStack as="li" key={crumb.href ?? crumb.label} gap={1} vAlign="center">
            {index > 0 && <AppIcon icon={ChevronRight} size="sm" className="text-secondary" />}
            <TopNavItem
              label={crumb.label}
              href={crumb.href}
              isSelected={index === crumbs.length - 1}
              className="group/crumb"
              icon={
                <AppIcon
                  icon={ICONS[crumb.kind]}
                  size="sm"
                  className="text-secondary transition-colors duration-200 group-hover/crumb:text-black group-focus-visible/crumb:text-black motion-reduce:transition-none"
                />
              }
            >
              {/* Long titles are cut with an ellipsis; the full text stays in the link. */}
              <Text color="inherit" maxLines={1} className="max-w-48 lg:max-w-72">
                {crumb.label}
              </Text>
            </TopNavItem>
          </HStack>
        ))}
      </HStack>
    </HStack>
  );
}
