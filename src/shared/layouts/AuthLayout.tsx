import {AppShell} from '@astryxdesign/core/AppShell';
import {Center} from '@astryxdesign/core/Center';
import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {Outlet} from 'react-router';
import {content} from '@/content/vi';
import {BrandMark} from '@/shared/components';

/** Public pages (login): centered column, no navigation. */
export function AuthLayout() {
  return (
    <AppShell variant="surface">
      <Center height="100%" padding={6}>
        <VStack gap={6} width="100%" maxWidth={400}>
          <HStack gap={2} vAlign="center">
            <BrandMark />
            <Text type="large" weight="bold">
              {content.common.appName}
            </Text>
          </HStack>
          <Outlet />
        </VStack>
      </Center>
    </AppShell>
  );
}
