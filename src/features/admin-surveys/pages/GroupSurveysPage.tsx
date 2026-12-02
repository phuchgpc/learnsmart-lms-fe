import {useId} from 'react';
import {VStack} from '@astryxdesign/core/VStack';
import {ClipboardList} from 'lucide-react';
import {usePageTitle} from '@/app/router/pageTitle';
import {content} from '@/content/vi';
import {useCurrentGroup} from '@/features/admin-groups/hooks/useCurrentGroup';
import {ErrorState, LoadingState, SectionHeader, StateMessage} from '@/shared/components';
import {TableFooter} from '@/shared/components/data';
import {useListParams} from '@/shared/hooks/useListParams';
import {useSurveys} from '../api/queries';
import {SurveysTable} from '../components/SurveysTable';

/** Surveys in the courses assigned to the group, with how many members answered. */
export default function GroupSurveysPage() {
  const group = useCurrentGroup();
  const copy = content.surveys;
  usePageTitle(content.reports.meta(copy.pageTitle, group.name));
  const headingId = useId();
  const list = useListParams([] as const);
  const surveys = useSurveys(group.id, {page: list.page, pageSize: list.pageSize});

  return (
    <VStack as="section" gap={5} aria-labelledby={headingId}>
      <SectionHeader
        id={headingId}
        title={copy.pageTitle}
        description={copy.description}
        meta={surveys.data && copy.count(surveys.data.count)}
      />
      {surveys.isPending ? (
        <LoadingState />
      ) : surveys.error ? (
        <ErrorState error={surveys.error} onRetry={() => void surveys.refetch()} />
      ) : (
        <>
          <SurveysTable
            groupId={group.id}
            rows={surveys.data.results}
            emptyState={
              <StateMessage
                icon={ClipboardList}
                headingLevel={3}
                title={copy.empty.title}
                description={copy.empty.description}
              />
            }
          />
          <TableFooter
            page={list.page}
            pageSize={list.pageSize}
            totalItems={surveys.data.count}
            onPageChange={list.setPage}
          />
        </>
      )}
    </VStack>
  );
}
