import { useRef, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Group,
  Modal,
  Paper,
  ScrollArea,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import { IconDownload } from '@tabler/icons-react';
import { MasterImportFileDropzone } from '@/components/ui/MasterImport/MasterImportFileDropzone';
import { useTranslation } from '@/i18n';
import type { OpeningRow } from '../../domain/beginningBalance';
import {
  UnknownOpeningAccountsError,
  type OpeningBalanceImportPreview,
  type OpeningBalanceImportApplied,
} from '../../domain/openingBalanceImport';
import { buildBalanceLines } from '../../domain/openingBalanceRules';
import {
  applyOpeningBalanceImport,
  downloadOpeningBalanceTemplate,
  previewOpeningBalanceImport,
} from '../../infrastructure/openingBalanceImportApi';
import { errorMessage } from '../../infrastructure/draftBalanceApi';

const MAX_BYTES = 5 * 1024 * 1024;
const previewMoney = (value: number, precision: number) =>
  new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: Math.min(Math.max(precision, 0), 20),
  }).format(value);

/** A number is formatted; text the server could not read is shown as the file has it. */
const previewAmount = (value: number | string | undefined, precision: number) => {
  if (value === undefined || value === '') return '—';
  return typeof value === 'number' ? previewMoney(value, precision) : value;
};

interface Props {
  opened: boolean;
  rows: OpeningRow[];
  onClose: () => void;
  onApply: (result: OpeningBalanceImportApplied) => void;
}

export function OpeningBalanceImportModal({ opened, rows, onClose, onApply }: Readonly<Props>) {
  const { t } = useTranslation('beginningBalances');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<OpeningBalanceImportPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const generation = useRef(0);

  const close = () => {
    if (applying) return;
    generation.current += 1;
    setFile(null);
    setPreview(null);
    setError(null);
    onClose();
  };

  const select = async (selected: File) => {
    generation.current += 1;
    const { current } = generation;
    setFile(selected);
    setPreview(null);
    setError(null);
    if (!/\.(xlsx|csv)$/i.test(selected.name) || selected.size > MAX_BYTES) {
      setError(t(selected.size > MAX_BYTES ? 'import.fileTooLarge' : 'import.invalidFile'));
      return;
    }
    setLoading(true);
    try {
      const result = await previewOpeningBalanceImport(selected);
      if (current === generation.current) setPreview(result);
    } catch (reason) {
      if (current === generation.current) setError(errorMessage(reason, t('import.previewFailed')));
    } finally {
      if (current === generation.current) setLoading(false);
    }
  };

  const download = async () => {
    setDownloading(true);
    setError(null);
    try {
      const blob = await downloadOpeningBalanceTemplate(buildBalanceLines(rows));
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'template-saldo-awal.xlsx';
      link.click();
      URL.revokeObjectURL(url);
    } catch (reason) {
      setError(errorMessage(reason, t('import.downloadFailed')));
    } finally {
      setDownloading(false);
    }
  };

  const apply = async () => {
    if (
      !file ||
      preview?.kind !== 'OPENING_BALANCE' ||
      !preview.canApply ||
      !preview.canImport ||
      preview.invalidRows > 0 ||
      !preview.previewToken
    ) {
      return;
    }
    const { current } = generation;
    setApplying(true);
    setError(null);
    try {
      const result = await applyOpeningBalanceImport(file, preview.previewToken);
      if (current !== generation.current) return;
      onApply(result);
      setFile(null);
      setPreview(null);
      onClose();
    } catch (reason) {
      if (current !== generation.current) return;
      setPreview(null);
      setError(
        reason instanceof UnknownOpeningAccountsError
          ? t('import.unknownAccounts', { count: reason.count })
          : errorMessage(reason, t('import.applyFailed'))
      );
    } finally {
      if (current === generation.current) setApplying(false);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={close}
      title={
        <>
          <Text fw={700}>{t('import.title')}</Text>
          <Text size="xs" c="dimmed">
            {t('import.subtitle')}
          </Text>
        </>
      }
      size="xl"
      closeOnClickOutside={!applying}
      closeOnEscape={!applying}
    >
      <Stack gap="md">
        <Paper withBorder radius="md" p="md" bg="gray.0">
          <Group justify="space-between" align="center">
            <div>
              <Text fw={600} size="sm">
                {t('import.templateTitle')}
              </Text>
              <Text size="xs" c="dimmed">
                {t('import.templateHint')}
              </Text>
            </div>
            <Button
              variant="default"
              leftSection={<IconDownload size={16} />}
              onClick={download}
              loading={downloading}
            >
              {t('import.download')}
            </Button>
          </Group>
        </Paper>
        <MasterImportFileDropzone
          file={file}
          rowCount={preview?.totalRows}
          maxFileSize={MAX_BYTES}
          disabled={loading || applying}
          onDrop={(selected) => {
            if (selected) {
              select(selected);
            } else {
              generation.current += 1;
              setFile(null);
              setPreview(null);
              setError(null);
            }
          }}
          onReject={() => setError(t('import.invalidFile'))}
        />
        {loading && <Text size="sm">{t('import.checking')}</Text>}
        {error && <Alert color="red">{error}</Alert>}
        {preview && (
          <Stack gap="sm">
            <Group gap="xs">
              <Badge color="gray">{t('import.totalRows', { count: preview.totalRows })}</Badge>
              <Badge color="teal">{t('import.validRows', { count: preview.validRows })}</Badge>
              <Badge color={preview.invalidRows ? 'red' : 'gray'}>
                {t('import.invalidRows', { count: preview.invalidRows })}
              </Badge>
            </Group>
            {preview.invalidRows > 0 ? (
              <Alert color="red">{t('import.fixFile')}</Alert>
            ) : (
              <Alert color="teal">{t('import.ready')}</Alert>
            )}
            <Text size="xs" c="dimmed">
              {t('import.totals', {
                debit: previewMoney(preview.summary.totalDebit, preview.precision),
                credit: previewMoney(preview.summary.totalCredit, preview.precision),
              })}
            </Text>
            <ScrollArea h={260}>
              <Table striped highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>{t('import.row')}</Table.Th>
                    <Table.Th>{t('import.account')}</Table.Th>
                    <Table.Th>{t('import.debit')}</Table.Th>
                    <Table.Th>{t('import.credit')}</Table.Th>
                    <Table.Th>{t('import.result')}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {preview.rows.map((row) => (
                    <Table.Tr key={row.rowNumber}>
                      <Table.Td>{row.rowNumber}</Table.Td>
                      <Table.Td>{row.values.accountNumber || '—'}</Table.Td>
                      <Table.Td>{previewAmount(row.values.debit, preview.precision)}</Table.Td>
                      <Table.Td>{previewAmount(row.values.credit, preview.precision)}</Table.Td>
                      <Table.Td>
                        {row.errors.length
                          ? row.errors.map((item) => (
                              <Text key={`${item.field}-${item.message}`} size="xs" c="red">
                                {item.message}
                              </Text>
                            ))
                          : t('import.valid')}
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </ScrollArea>
          </Stack>
        )}
        <Group justify="flex-end">
          <Button variant="default" onClick={close} disabled={applying}>
            {t('import.cancel')}
          </Button>
          <Button
            onClick={apply}
            loading={applying}
            disabled={
              preview?.kind !== 'OPENING_BALANCE' ||
              !preview.canApply ||
              !preview.canImport ||
              !preview.previewToken ||
              preview.invalidRows > 0
            }
          >
            {t('import.apply', { count: preview?.validRows ?? 0 })}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
