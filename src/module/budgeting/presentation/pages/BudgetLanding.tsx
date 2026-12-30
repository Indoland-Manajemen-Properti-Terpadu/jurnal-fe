import { Badge, Button, Group, Menu, Paper, Select, Stack, Text, ThemeIcon } from '@mantine/core';
import { IconCash, IconDownload, IconPlus, IconScale } from '@tabler/icons-react';
import { ModuleHeader } from '@/components/ModuleHeader/ModuleHeader';
import { useTranslation } from '@/i18n';
import { BudgetNeedActionsDialog } from './BudgetNeedActionsDialog';

type Props = {
  year: number;
  setYear: (year: number) => void;
  canCreate: boolean;
  onCreate: () => void;
  showEmpty: boolean;
  showApprovedActions: boolean;
  canRevise: boolean;
  onRevise: () => void;
  onExport: (format: 'pdf' | 'xlsx' | 'csv') => void;
};

export function BudgetLanding({
  year,
  setYear,
  canCreate,
  onCreate,
  showEmpty,
  showApprovedActions,
  canRevise,
  onRevise,
  onExport,
}: Props) {
  const { t } = useTranslation('budgeting');
  const currentYear = new Date().getFullYear();
  const years = [currentYear, currentYear + 1];
  const yearOptions: { value: string; label: string; disabled?: boolean }[] = years.map(
    (value) => ({ value: String(value), label: String(value) })
  );
  if (!years.includes(year)) {
    yearOptions.push({ value: String(year), label: String(year), disabled: true });
  }
  return (
    <Stack gap="lg">
      <ModuleHeader
        icon={IconCash}
        title={t('title')}
        description={t('description')}
        actions={
          <>
            <BudgetNeedActionsDialog onSelectYear={setYear} />
            <Select
              aria-label={t('year')}
              data={yearOptions}
              value={String(year)}
              onChange={(value) => {
                if (value && years.includes(Number(value))) setYear(Number(value));
              }}
              w={105}
            />
            {canCreate && (
              <Button leftSection={<IconPlus size={16} />} onClick={onCreate}>
                {t('new')} {year}
              </Button>
            )}
            {showApprovedActions && (
              <>
                <Menu shadow="md">
                  <Menu.Target>
                    <Button variant="default" leftSection={<IconDownload size={16} />}>
                      {t('export')}
                    </Button>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Item onClick={() => onExport('pdf')}>PDF</Menu.Item>
                    <Menu.Item onClick={() => onExport('xlsx')}>Excel</Menu.Item>
                    <Menu.Item onClick={() => onExport('csv')}>CSV</Menu.Item>
                  </Menu.Dropdown>
                </Menu>
                {canRevise && <Button onClick={onRevise}>{t('edit')}</Button>}
              </>
            )}
          </>
        }
      />
      {showEmpty && (
        <>
          <Paper withBorder radius="lg" p="lg">
            <Group justify="space-between" gap="md">
              <Text size="sm">{t('noApprovedThisYear')}</Text>
              <Badge color="gray" variant="light" size="lg">
                {t('notPrepared')}
              </Badge>
            </Group>
          </Paper>
          <Paper
            withBorder
            radius="lg"
            p="xl"
            mih={235}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <Stack align="center" justify="center" gap="sm" ta="center">
              <ThemeIcon color="gray" variant="light" radius="xl" size={46}>
                <IconScale size={23} />
              </ThemeIcon>
              <Text fw={700}>{t('emptyTitle', { year })}</Text>
              <Text c="dimmed" maw={520}>
                {t('emptyHelp')}
              </Text>
            </Stack>
          </Paper>
        </>
      )}
    </Stack>
  );
}
