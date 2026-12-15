import {
  ActionIcon,
  Paper,
  ThemeIcon,
  Select,
  Alert,
  Box,
  Button,
  Group,
  Menu,
  Skeleton,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import {
  IconArrowsExchange,
  IconChevronDown,
  IconDownload,
  IconPrinter,
} from '@tabler/icons-react';
import {
  format,
  endOfMonth,
  endOfYear,
  parseISO,
  differenceInCalendarMonths,
  differenceInCalendarYears,
} from 'date-fns';
import { notifications } from '@mantine/notifications';
import { AppShellLayout } from '@/components/AppShellLayout';
import { useTranslation } from '@/i18n';
import { useCompanySite } from '@/module/profile';
import { statusOf } from '../../infrastructure/reportRequest';
import { useEquityChangeReport } from '../hooks/useEquityChangeReport';
import { ReportBackButton } from '../components/shared/ReportBackButton';
import { ProfitLossPeriodFilters } from '../components/profit-loss/ProfitLossPeriodFilters';
import classes from '../components/equity-changes/EquityChangesTable.module.css';
import EquityChangesTable from '../components/equity-changes/EquityChangesTable';

export default function EquityChangesPage() {
  const { t, currentLanguage } = useTranslation('reports');
  const { site } = useCompanySite();
  const { query, allowed, filters, download, view, setView } = useEquityChangeReport();
  const report = query.data;
  const denied = !allowed || statusOf(query.error) === 403;
  const unit = filters.breakdown;
  const today = new Date();
  const year = today.getFullYear();
  const choices = Array.from({ length: unit === 'year' ? 21 : 252 }, (_, i) => {
    const day = unit === 'year' ? new Date(year - 20 + i, 0, 1) : new Date(year - 20, i, 1);
    return {
      value: format(day, unit === 'year' ? 'yyyy' : 'yyyy-MM'),
      label: new Intl.DateTimeFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
        year: 'numeric',
        ...(unit === 'month' ? { month: 'short' as const } : {}),
      }).format(day),
    };
  });
  const pick = (part: 'startDate' | 'endDate', value: string | null) => {
    if (!value || !unit) return;
    const start =
      part === 'startDate'
        ? parseISO(value + (unit === 'year' ? '-01-01' : '-01'))
        : parseISO(filters.period.startDate);
    const baseEnd =
      part === 'endDate'
        ? parseISO(value + (unit === 'year' ? '-01-01' : '-01'))
        : parseISO(filters.period.endDate);
    const end = unit === 'month' ? endOfMonth(baseEnd) : endOfYear(baseEnd);
    const capped = end > today ? today : end;
    const count =
      (unit === 'month'
        ? differenceInCalendarMonths(capped, start)
        : differenceInCalendarYears(capped, start)) + 1;
    if (count <= 0 || count > (unit === 'month' ? 12 : 5)) {
      notifications.show({
        color: 'orange',
        message: t(unit === 'year' ? 'equityChanges.yearLimit' : 'equityChanges.monthLimit'),
      });
      return;
    }
    if (count > 0) {
      filters.onPeriodChange({
        startDate: format(start, 'yyyy-MM-dd'),
        endDate: format(capped, 'yyyy-MM-dd'),
      });
    }
  };
  return (
    <AppShellLayout>
      <Stack gap="lg" px="sm" pb="lg" className={classes.page}>
        <Group>
          <ReportBackButton plain label={t('profitLoss.backToReportCenter')} />
        </Group>
        <Paper withBorder radius="lg" p="lg">
          <Group justify="space-between" align="center" wrap="wrap">
            <ThemeIcon size={40} radius="md">
              <IconArrowsExchange size={23} />
            </ThemeIcon>
            <Box flex={1} miw={240}>
              <Title order={2} fz="xl">
                {report?.title ?? t('equityChanges.title')}
              </Title>
              <Text size="sm" c="dimmed">
                {t(
                  report?.nonprofit ? 'equityChanges.netDescription' : 'equityChanges.description'
                )}
              </Text>
            </Box>
            <Group gap="sm" className={classes.headerActions}>
              <ActionIcon
                aria-label={t('equityChanges.print')}
                variant="default"
                size="input-sm"
                disabled={!report}
                onClick={() => window.print()}
              >
                <IconPrinter size={17} />
              </ActionIcon>
              <Menu position="bottom-end">
                <Menu.Target>
                  <Button
                    variant="default"
                    loading={download.isPending}
                    disabled={!report}
                    leftSection={<IconDownload size={16} />}
                    rightSection={<IconChevronDown size={14} />}
                  >
                    {t('common.export')}
                  </Button>
                </Menu.Target>
                <Menu.Dropdown>
                  {(['pdf', 'xlsx', 'csv'] as const).map((type) => (
                    <Menu.Item key={type} onClick={() => download.mutate(type)}>
                      {type === 'pdf'
                        ? t('common.formatPdf')
                        : type === 'xlsx'
                          ? t('common.formatXlsx')
                          : t('common.formatCsv')}
                    </Menu.Item>
                  ))}
                </Menu.Dropdown>
              </Menu>
            </Group>
          </Group>
        </Paper>
        {!denied && (
          <ProfitLossPeriodFilters
            {...filters}
            breakdownControl={
              <>
                <Group gap="xs" wrap="nowrap">
                  <Select
                    aria-label={t(
                      unit === 'year' ? 'equityChanges.fromYear' : 'equityChanges.fromMonth'
                    )}
                    data={choices}
                    value={filters.period.startDate.slice(0, unit === 'year' ? 4 : 7)}
                    onChange={(v) => pick('startDate', v)}
                    style={{ flex: 1 }}
                  />
                  <Text size="xs">{t('profitLoss.periodUntil')}</Text>
                  <Select
                    aria-label={t(
                      unit === 'year' ? 'equityChanges.toYear' : 'equityChanges.toMonth'
                    )}
                    data={choices}
                    value={filters.period.endDate.slice(0, unit === 'year' ? 4 : 7)}
                    onChange={(v) => pick('endDate', v)}
                    style={{ flex: 1 }}
                  />
                </Group>
                <Text size="xs" c="dimmed" mt={4}>
                  {t(unit === 'year' ? 'equityChanges.yearLimit' : 'equityChanges.monthLimit')}
                </Text>
              </>
            }
          />
        )}
        {denied ? (
          <Alert color="orange">{t('equityChanges.denied')}</Alert>
        ) : query.isError ? (
          <Alert color="red">
            {t('equityChanges.error')}{' '}
            <Button variant="subtle" onClick={() => query.refetch()}>
              {t('common.retry')}
            </Button>
          </Alert>
        ) : report ? (
          <EquityChangesTable report={report} company={site?.name} view={view} onChange={setView} />
        ) : (
          <Skeleton height={420} />
        )}
      </Stack>
    </AppShellLayout>
  );
}
