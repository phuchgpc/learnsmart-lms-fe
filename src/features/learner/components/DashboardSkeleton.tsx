import {Grid} from '@astryxdesign/core/Grid';
import {Skeleton} from '@astryxdesign/core/Skeleton';
import {VStack} from '@astryxdesign/core/VStack';
import {PageFrame} from '@/shared/components';

/** Dashboard placeholder while courses and paths load. */
export function DashboardSkeleton() {
  return (
    <PageFrame width="wide" gap={10}>
      <Skeleton height={256} radius={4} />
      <VStack gap={4}>
        <Skeleton width={280} height={28} />
        <Grid columns={{minWidth: 260, max: 3, repeat: 'fill'}} gap={4}>
          {[0, 1, 2].map(index => (
            <Skeleton key={index} index={index} height={320} radius={4} />
          ))}
        </Grid>
      </VStack>
    </PageFrame>
  );
}
