import {HStack} from '@astryxdesign/core/HStack';
import {Pagination} from '@astryxdesign/core/Pagination';
import {Text} from '@astryxdesign/core/Text';
import {content} from '@/content/vi';

export interface TableFooterProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}

/** "1–20 / 57" + page links; hidden when everything fits on one page. */
export function TableFooter({page, pageSize, totalItems, onPageChange}: TableFooterProps) {
  if (totalItems <= pageSize && page === 1) return null;
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, totalItems);
  return (
    <HStack gap={4} hAlign="between" vAlign="center" wrap="wrap">
      <Text type="supporting" color="secondary">
        {content.common.range(first, last, totalItems)}
      </Text>
      <Pagination
        page={page}
        onChange={onPageChange}
        totalItems={totalItems}
        pageSize={pageSize}
        label={content.common.pagination}
        size="sm"
      />
    </HStack>
  );
}
