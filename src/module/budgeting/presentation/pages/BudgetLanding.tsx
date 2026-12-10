import {
  Badge,
  Button,
  Group,
  Menu,
  Paper,
  Select,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { IconCash, IconDownload, IconPlus, IconScale } from '@tabler/icons-react';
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
  const years = Array.from({ length: 7 }, (_, index) => year - 3 + index);
  return (
    <Stack gap="lg">
      <Paper withBorder radius="lg" p="lg">
        <Group justify="space-between" align="center" gap="md" wrap="wrap">
          <Group align="flex-start" wrap="nowrap" style={{ flex: '1 1 520px' }}>
            <ThemeIcon size={40} radius="md" color="primary">
              <IconCash size={21} />
            </ThemeIcon>
            <div>
              <Title order={3} fz="lg">
                {t('title')}
              </Title>
              <Text size="sm" c="dimmed">
                {t('description')}
              </Text>
            </div>
          </Group>
          <Group gap="sm" wrap="wrap" justify="flex-end">
            <BudgetNeedActionsDialog onSelectYear={setYear} />
            <Select
              aria-label={t('year')}
              data={years.map((value) => ({ value: String(value), label: String(value) }))}
              value={String(year)}
              onChange={(value) => value && setYear(Number(value))}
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
          </Group>
        </Group>
      </Paper>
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
