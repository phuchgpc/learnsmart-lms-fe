import {HStack} from '@astryxdesign/core/HStack';
import {Selector} from '@astryxdesign/core/Selector';
import {VStack} from '@astryxdesign/core/VStack';
import {Award} from 'lucide-react';
import {paths} from '@/app/router/paths';
import {content} from '@/content/vi';
import {ErrorState, LoadingState, Page} from '@/shared/components';
import {ListEmpty, SearchField, TableFooter} from '@/shared/components/data';
import {useListParams} from '@/shared/hooks/useListParams';
import {useCertificateTemplates} from '../api/queries';
import {TemplateTable} from '../components/TemplateTable';
import {ALL, TEMPLATE_KIND_FILTER_OPTIONS} from '../config/templateOptions';
import type {TemplateKind} from '../model/types';

const FILTERS = ['q', 'template'] as const;
const KINDS: readonly TemplateKind[] = ['custom', 'default'];
const copy = content.certificates;

const toKind = (value: string | undefined) =>
  KINDS.includes(value as TemplateKind) ? (value as TemplateKind) : undefined;

/** Master admin: which template each course's certificates use (SAD 5.7, item 19). */
export default function CertificateTemplatesPage() {
  const list = useListParams(FILTERS);
  const kind = toKind(list.filters.template);
  const templates = useCertificateTemplates({
    search: list.filters.q,
    template: kind,
    page: list.page,
    pageSize: list.pageSize,
  });

  return (
    <Page title={copy.pageTitle} description={copy.description}>
      <HStack gap={3} wrap="wrap" vAlign="end">
        <SearchField
          label={copy.searchLabel}
          placeholder={copy.searchPlaceholder}
          value={list.filters.q}
          onChange={value => list.setFilter('q', value)}
        />
        <Selector
          label={copy.templateLabel}
          isLabelHidden
          options={TEMPLATE_KIND_FILTER_OPTIONS}
          value={kind ?? ALL}
          onChange={value =>
            list.setFilter('template', value === ALL ? undefined : (value ?? undefined))
          }
          width={260}
        />
      </HStack>

      {templates.isPending ? (
        <LoadingState />
      ) : templates.error ? (
        <ErrorState error={templates.error} onRetry={() => void templates.refetch()} />
      ) : (
        <VStack gap={4}>
          <TemplateTable
            rows={templates.data.results}
            templateHref={paths.admin.certificateTemplate}
            emptyState={
              <ListEmpty
                icon={Award}
                isFiltered={Boolean(list.filters.q || kind)}
                empty={copy.empty}
                noResults={copy.noResults}
                onClear={list.clearFilters}
              />
            }
          />
          <TableFooter
            page={list.page}
            pageSize={list.pageSize}
            totalItems={templates.data.count}
            onPageChange={list.setPage}
          />
        </VStack>
      )}
    </Page>
  );
}
