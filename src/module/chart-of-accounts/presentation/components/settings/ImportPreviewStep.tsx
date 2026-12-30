import React, { useEffect } from 'react';
import { Alert, Button, SegmentedControl, Stack, Text, TextInput } from '@mantine/core';
import { IconAlertTriangle, IconCheck, IconChevronLeft, IconSearch } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type {
  ImportFilter,
  ImportPreviewRow,
} from '@/module/chart-of-accounts/domain/importPreview';
import { ImportPagination } from '@/components/ui/MasterImport/ImportPagination';
import { useImportPaging } from '@/components/ui/MasterImport/useImportPaging';
import {
  MasterImportPreviewTable,
  type MasterImportSummaryColumn,
} from '@/components/ui/MasterImport/MasterImportPreviewTable';

interface ImportPreviewStepProps {
  totalRows: number;
  validCount: number;
  invalidCount: number;
  rows: ImportPreviewRow[];
  filter: ImportFilter;
  onFilterChange: (filter: ImportFilter) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

interface ImportPreviewActionsProps {
  validCount: number;
  invalidCount: number;
  canImport?: boolean;
  isCommitting: boolean;
  onBack: () => void;
  onCommit: () => void;
}

/** The buttons of step 2, shown in the footer of the dialog. */
export const ImportPreviewActions: React.FC<ImportPreviewActionsProps> = ({
  validCount,
  invalidCount,
  canImport = false,
  isCommitting,
  onBack,
  onCommit,
}) => {
  const { t } = useTranslation('chartOfAccounts');
  return (
    <>
      <Button
        variant="default"
        radius="md"
        leftSection={<IconChevronLeft size={16} />}
        onClick={onBack}
        disabled={isCommitting}
      >
        {t('settings.import.changeFile')}
      </Button>
      <Button
        color="primary"
        radius="md"
        rightSection={<IconCheck size={16} />}
        onClick={onCommit}
        loading={isCommitting}
        disabled={!canImport || validCount === 0 || invalidCount > 0}
      >
        {t('settings.import.commit', { count: validCount })}
      </Button>
    </>
  );
};

const text = (value: unknown) => (typeof value === 'string' && value ? value : '');

/** The columns of an account file, grouped so they fit the dialog without sideways scrolling. */
const usePreviewColumns = (): MasterImportSummaryColumn[] => {
  const { t } = useTranslation('chartOfAccounts');
  return [
    {
      key: 'accountNumber',
      title: t('settings.import.colNumber'),
      render: (values) => (
        <Text size="sm" fw={600} style={{ whiteSpace: 'nowrap' }}>
          {text(values.accountNumber) || '—'}
        </Text>
      ),
    },
    {
      key: 'name',
      title: t('settings.import.colName'),
      render: (values) => {
        // a formula cell comes back from the server as the text "NaN"
        const name = !values.isValid && values.name === 'NaN' ? '' : text(values.name);
        return (
          <Text size="sm" fw={600}>
            {name || '—'}
          </Text>
        );
      },
    },
    {
      key: 'category',
      title: t('settings.import.colCategory'),
      render: (values) => text(values.categoryName) || text(values.categoryID) || '—',
    },
    {
      key: 'contra',
      title: t('settings.import.colContra'),
      render: (values) =>
        typeof values.isContraText === 'string'
          ? values.isContraText
          : t(values.isContra ? 'settings.import.yes' : 'settings.import.no'),
    },
    {
      key: 'tax',
      title: t('settings.import.colTax'),
      render: (values) => text(values.defaultTaxName) || text(values.defaultTaxText) || '—',
    },
    {
      key: 'parent',
      title: t('settings.import.colParent'),
      render: (values) => text(values.headAccountNumber) || '—',
    },
    {
      key: 'desc',
      title: t('settings.import.colDescription'),
      render: (values) => text(values.desc) || '—',
    },
  ];
};

/** Step 2 of the import wizard: filters and the preview table. */
export const ImportPreviewStep: React.FC<ImportPreviewStepProps> = ({
  totalRows,
  validCount,
  invalidCount,
  rows,
  filter,
  onFilterChange,
  searchQuery,
  onSearchChange,
}) => {
  const { t } = useTranslation('chartOfAccounts');
  const { t: tCommon } = useTranslation('common');
  const summaryColumns = usePreviewColumns();
  const { visible: visibleRows, setPage, paging } = useImportPaging(rows);
  useEffect(() => setPage(1), [filter, searchQuery, setPage]);

  return (
    <Stack gap="md">
      <SegmentedControl
        fullWidth
        radius="md"
        value={filter}
        onChange={(val) => onFilterChange(val as ImportFilter)}
        data={[
          { label: t('settings.import.filterAll'), value: 'all' },
          { label: t('settings.import.filterValid', { count: validCount }), value: 'valid' },
          { label: t('settings.import.filterError', { count: invalidCount }), value: 'invalid' },
        ]}
      />

      {invalidCount > 0 && (
        <Alert
          icon={<IconAlertTriangle size={16} />}
          color="orange"
          variant="light"
          radius="md"
          title={t('settings.import.warnTitle')}
        >
          {t('settings.import.warnBody', { wrong: invalidCount, total: totalRows })}
        </Alert>
      )}

      <TextInput
        placeholder={t('settings.import.searchPlaceholder')}
        leftSection={<IconSearch size={15} color="var(--mantine-color-dimmed)" />}
        size="sm"
        value={searchQuery}
        onChange={(e) => onSearchChange(e.currentTarget.value)}
      />

      <MasterImportPreviewTable
        columns={[]}
        summaryColumns={summaryColumns}
        scrollWidth={1500}
        maxHeight="max(220px, calc(90dvh - 545px))"
        rows={visibleRows.map(({ item, isValid, errors, errorFields }, index) => ({
          rowNumber: item.rowNumber ?? index,
          values: { ...item, isValid },
          errors: isValid
            ? []
            : (errors?.length ? errors : errorFields || [t('settings.import.invalidFormat')]).map(
                (message) => ({ field: '', message })
              ),
        }))}
        rowLabel={tCommon('masterImport.colRow')}
        errorTitle={tCommon('masterImport.resultColumn')}
        readyLabel={tCommon('masterImport.rowReady')}
        noRowsLabel={t('settings.import.noMatch')}
      />
      <ImportPagination {...paging} />
    </Stack>
  );
};
