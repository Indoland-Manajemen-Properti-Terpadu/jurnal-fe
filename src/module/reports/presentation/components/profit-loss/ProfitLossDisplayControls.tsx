import React from 'react';
import { Group, SegmentedControl, Switch } from '@mantine/core';
import { ReportSearchInput } from '@/module/reports/presentation/components/shared/ReportSearchInput';
import { useTranslation } from '@/i18n';

import classes from './ProfitLossStatementTable.module.css';

interface ProfitLossDisplayControlsProps {
  search: string;
  onSearchChange: (search: string) => void;
  hideZero: boolean;
  onHideZeroChange: (hideZero: boolean) => void;
  mode: 'rinci' | 'ringkas';
  onModeChange: (mode: 'rinci' | 'ringkas') => void;
}

export const ProfitLossDisplayControls: React.FC<ProfitLossDisplayControlsProps> = ({
  search,
  onSearchChange,
  hideZero,
  onHideZeroChange,
  mode,
  onModeChange,
}) => {
  const { t } = useTranslation('reports');

  return (
    <Group
      justify="space-between"
      align="center"
      wrap="wrap"
      gap="sm"
      px="md"
      py="sm"
      bg="gray.0"
      className={classes.toolbar}
    >
      <ReportSearchInput
        value={search}
        onChange={onSearchChange}
        placeholder={t('profitLoss.searchAccounts')}
      />
      <Group gap="lg" align="center">
        <Switch
          size="sm"
          color="primary"
          checked={hideZero}
          onChange={(event) => onHideZeroChange(event.currentTarget.checked)}
          label={t('profitLoss.hideZero')}
          aria-label={t('profitLoss.hideZero')}
        />

        <SegmentedControl
          size="sm"
          radius="md"
          value={mode}
          onChange={(value) => onModeChange(value as 'rinci' | 'ringkas')}
          data={[
            { label: t('profitLoss.viewDetailed'), value: 'rinci' },
            { label: t('profitLoss.viewSummary'), value: 'ringkas' },
          ]}
          aria-label={t('profitLoss.viewLabel')}
        />
      </Group>
    </Group>
  );
};
