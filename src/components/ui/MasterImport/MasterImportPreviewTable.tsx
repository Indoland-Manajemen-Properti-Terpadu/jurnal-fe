import { ScrollArea, Stack, Table, Text } from '@mantine/core';
import type { MasterImportColumn, MasterImportRow } from '@/lib/http/masterImport';

interface MasterImportPreviewTableProps {
  columns: MasterImportColumn[];
  rows: MasterImportRow[];
  rowLabel: string;
  errorTitle: string;
  errorLabel: string;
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

export function MasterImportPreviewTable({
  columns,
  rows,
  rowLabel,
  errorTitle,
  errorLabel,
  noRowsLabel,
}: Readonly<MasterImportPreviewTableProps>) {
  return (
    <ScrollArea h={300} type="auto">
      <Table.ScrollContainer minWidth={Math.max(720, 160 + columns.length * 150)}>
        <Table withTableBorder withColumnBorders verticalSpacing="xs" fz="xs" bg="white">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{rowLabel}</Table.Th>
              <Table.Th miw={220}>{errorTitle}</Table.Th>
              {columns.map((column) => (
                <Table.Th key={column.key}>{column.title}</Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((row) => (
              <Table.Tr key={row.rowNumber} bg={row.errors.length > 0 ? 'red.0' : undefined}>
                <Table.Td>{row.rowNumber}</Table.Td>
                <Table.Td>
                  {row.errors.length === 0 ? (
                    <Text c="dimmed">{errorLabel}</Text>
                  ) : (
                    <Stack gap={2}>
                      {row.errors.map((error, index) => {
                        const field =
                          columns.find((column) => column.key === error.field)?.title ??
                          error.field;
                        return (
                          <Text key={`${error.field}-${index}`} c="red.8">
                            <Text span fw={700}>
                              {field}:{' '}
                            </Text>
                            {error.message}
                          </Text>
                        );
                      })}
                    </Stack>
                  )}
                </Table.Td>
                {columns.map((column) => (
                  <Table.Td key={column.key}>{cellText(row.values[column.key])}</Table.Td>
                ))}
              </Table.Tr>
            ))}
            {rows.length === 0 && (
              <Table.Tr>
                <Table.Td colSpan={columns.length + 2}>
                  <Text ta="center" c="dimmed" py="sm">
                    {noRowsLabel}
                  </Text>
                </Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </ScrollArea>
  );
}

export default MasterImportPreviewTable;
