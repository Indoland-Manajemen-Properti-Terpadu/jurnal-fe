import { Badge, Paper, Stack, Table, Text } from '@mantine/core';
import type { CSSProperties, ReactNode } from 'react';
import type { MasterImportColumn, MasterImportRow } from '@/lib/http/masterImport';

/** A hand-picked column that may sum up several fields of the file. */
export interface MasterImportSummaryColumn {
  key: string;
  title: string;
  render: (values: Record<string, unknown>, row: MasterImportRow) => ReactNode;
}

interface MasterImportPreviewTableProps {
  /** Every column in the file: shown as they are, and used to name the field an error is about. */
  columns: MasterImportColumn[];
  summaryColumns?: MasterImportSummaryColumn[];
  /** Keeps hand-picked columns roomy and lets the table scroll sideways instead of fitting them in. */
  scrollWidth?: number;
  /** A shorter table for a dialog that has more above it, so its sideways scrollbar stays in view. */
  maxHeight?: number | string;
  rows: MasterImportRow[];
  rowLabel: string;
  errorTitle: string;
  readyLabel: string;
  noRowsLabel: string;
}

const cellText = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
};

const ROW_WIDTH = 64;
const ERROR_WIDTH = 240;
/** A hand-picked set of columns is meant to fit the dialog, so its result column is narrower. */
const SUMMARY_ERROR_WIDTH = 170;

/** The row number and the check result stay in view while the columns between them scroll. */
// Sticky cells need the table itself not to clip, and borders that move with their cell.
const TABLE_STYLE: CSSProperties = {
  overflow: 'visible',
  borderCollapse: 'separate',
  borderSpacing: 0,
};
const ROW_LINE: CSSProperties = { borderBottom: '1px solid var(--mantine-color-gray-3)' };
const HEADER = 'var(--jurnal-color-table-header)';
const SURFACE = 'var(--jurnal-color-surface)';

const pinned = (side: 'left' | 'right', width: number, background: string): CSSProperties => ({
  position: 'sticky',
  [side]: 0,
  width,
  minWidth: width,
  maxWidth: width,
  zIndex: 1,
  background,
});

export function MasterImportPreviewTable({
  columns,
  summaryColumns,
  scrollWidth,
  maxHeight = 360,
  rows,
  rowLabel,
  errorTitle,
  readyLabel,
  noRowsLabel,
}: Readonly<MasterImportPreviewTableProps>) {
  const shown: MasterImportSummaryColumn[] =
    summaryColumns ??
    columns.map(({ key, title }) => ({ key, title, render: (values) => cellText(values[key]) }));

  const fitted = Boolean(summaryColumns) && !scrollWidth;
  const resultWidth = fitted ? SUMMARY_ERROR_WIDTH : ERROR_WIDTH;
  const minWidth =
    scrollWidth ?? (fitted ? 720 : Math.max(720, ROW_WIDTH + ERROR_WIDTH + shown.length * 150));
  // the header stays put while the rows scroll
  const head = (style?: CSSProperties): CSSProperties => ({
    position: 'sticky',
    top: 0,
    ...style,
    // after the spread: a pinned header must not fall back to the body cells' layer
    zIndex: style ? 3 : 2,
  });

  return (
    <Paper withBorder radius="md" p={0} style={{ overflow: 'hidden' }}>
      {/* One scroller for both directions: the pinned cells stick to it. */}
      <Table.ScrollContainer
        type="native"
        minWidth={minWidth}
        style={{ maxHeight, overflow: 'auto' }}
      >
        <Table
          verticalSpacing="sm"
          horizontalSpacing={fitted ? 'sm' : 'md'}
          style={TABLE_STYLE}
          styles={{ th: ROW_LINE, td: ROW_LINE }}
        >
          <Table.Thead>
            <Table.Tr>
              <Table.Th fw={700} style={head(pinned('left', ROW_WIDTH, HEADER))}>
                {rowLabel}
              </Table.Th>
              {shown.map((column) => (
                <Table.Th key={column.key} fw={700} bg={HEADER} style={head()}>
                  {column.title}
                </Table.Th>
              ))}
              <Table.Th fw={700} style={head(pinned('right', resultWidth, HEADER))}>
                {errorTitle}
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((row) => (
              <Table.Tr key={row.rowNumber}>
                <Table.Td style={pinned('left', ROW_WIDTH, SURFACE)}>{row.rowNumber}</Table.Td>
                {shown.map((column) => (
                  <Table.Td key={column.key}>{column.render(row.values, row)}</Table.Td>
                ))}
                <Table.Td style={pinned('right', resultWidth, SURFACE)}>
                  {row.errors.length === 0 ? (
                    <Badge color="green" variant="light" radius="sm" tt="none">
                      {readyLabel}
                    </Badge>
                  ) : (
                    <Stack gap={4}>
                      {row.errors.map((error, index) => {
                        const title = columns.find((column) => column.key === error.field)?.title;
                        return (
                          <Text key={`${error.field}-${index}`} size="sm" c="red.7">
                            {title && (
                              <Text span inherit fw={700}>
                                {title}:{' '}
                              </Text>
                            )}
                            {error.message}
                          </Text>
                        );
                      })}
                    </Stack>
                  )}
                </Table.Td>
              </Table.Tr>
            ))}
            {rows.length === 0 && (
              <Table.Tr>
                <Table.Td colSpan={shown.length + 2}>
                  <Text ta="center" c="dimmed" py="sm">
                    {noRowsLabel}
                  </Text>
                </Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Paper>
  );
}

export default MasterImportPreviewTable;
