import { useState } from 'react';

export const IMPORT_PAGE_SIZES = [10, 20, 50, 100];

/** Paging over the rows of an import preview. The page is pulled back when the rows shrink. */
export function useImportPaging<T>(rows: T[]) {
  const [requested, setPage] = useState(1);
  const [size, setSize] = useState(IMPORT_PAGE_SIZES[0]);
  const pageCount = Math.max(1, Math.ceil(rows.length / size));
  const page = Math.min(requested, pageCount);
  const start = (page - 1) * size;
  const visible = rows.slice(start, start + size);

  return {
    visible,
    setPage,
    /** Everything `ImportPagination` needs. */
    paging: {
      page,
      pageCount,
      size,
      from: start + 1,
      to: start + visible.length,
      total: rows.length,
      onPageChange: setPage,
      onSizeChange: (next: number) => {
        setSize(next);
        setPage(1);
      },
    },
  };
}
