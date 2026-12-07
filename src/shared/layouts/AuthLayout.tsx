import {Center} from '@astryxdesign/core/Center';
import {HStack} from '@astryxdesign/core/HStack';
import {StackItem} from '@astryxdesign/core/Stack';
import {VStack} from '@astryxdesign/core/VStack';
import {m} from 'framer-motion';
import {Outlet, useLocation} from 'react-router';
import {authBackground, authVisual} from '@/features/auth/config/authVisual';
import {BrandLogo} from '@/shared/components/BrandMark';
import {MotionVStack} from '@/shared/motion/MotionVStack';
import {enterUp, revealMedia} from '@/shared/motion/presets';

/**
 * Auth screens: full-screen split. Left half — image, full bleed (from 1024px up; hidden on
 * smaller screens). Right half — a soft pattern as its background, with the centered brand
 * and the page's form in one 400px column.
 * The layout stays mounted between auth pages, so only the form animates in.
 */
export function AuthLayout() {
  const {pathname} = useLocation();

  return (
    <HStack as="main" className="min-h-dvh bg-surface">
      <StackItem size="fill" className="relative hidden basis-0 overflow-hidden lg:block">
        <m.img
          src={authVisual.src}
          srcSet={authVisual.srcSet}
          sizes={authVisual.sizes}
          alt={authVisual.alt}
          fetchPriority="high"
          className="absolute inset-0 size-full object-cover"
          {...revealMedia}
        />
      </StackItem>
      <StackItem size="fill" className="relative basis-0 overflow-hidden">
        <img
          src={authBackground.src}
          alt={authBackground.alt}
          decoding="async"
          className="absolute inset-0 size-full object-cover object-left"
        />
        <Center axis="horizontal" height="100%" className="relative px-6 py-8 sm:px-12">
          <VStack width="100%" maxWidth={400} height="100%" gap={10}>
            <HStack hAlign="center">
              <BrandLogo size="md" />
            </HStack>
            <StackItem size="fill">
              <Center axis="vertical" height="100%">
                <MotionVStack key={pathname} width="100%" {...enterUp}>
                  <Outlet />
                </MotionVStack>
              </Center>
            </StackItem>
          </VStack>
        </Center>
      </StackItem>
    </HStack>
  );
}
