import {Grid} from '@astryxdesign/core/Grid';
import {UsersRound} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {MAX_PAGE_SIZE} from '@/lib/api/pagination';
import {ErrorState, LoadingState, Page, StateMessage} from '@/shared/components';
import {useGroups} from '../api/queries';
import {GroupCard} from '../components/GroupCard';

/** Groups the user administers or is course staff of — the admin area's landing page. */
export default function GroupsPage() {
  const copy = content.admin.groups;
  const {data, isPending, error, refetch} = useGroups({pageSize: MAX_PAGE_SIZE});
  const groups = data?.results.filter(group => group.is_admin || group.is_staff) ?? [];

  return (
    <Page title={copy.pageTitle} description={copy.description} width="wide">
      {isPending ? (
        <LoadingState />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : groups.length === 0 ? (
        <StateMessage
          icon={UsersRound}
          title={copy.empty.title}
          description={copy.empty.description}
        />
      ) : (
        <Grid columns={{minWidth: 280, max: 3, repeat: 'fill'}} gap={4} align="stretch">
          {groups.map(group => (
            <GroupCard key={group.id} group={group} href={paths.admin.group(group.id)} />
          ))}
        </Grid>
      )}
    </Page>
  );
}
