import type { ReactNode } from 'react';
import { Anchor, Box, Divider, Grid, Group, Paper, Stack, Text, ThemeIcon } from '@mantine/core';
import { IconCalculator, IconInfoCircle } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { formatDateTime, formatIDR } from '@/module/sales/domain/saleFormat';
import type { SaleReturn } from '@/module/sales/domain/saleReturn';

export function ReturnSection({
  title,
  subtitle,
  icon,
  action,
  children,
}: Readonly<{
  title: string;
  subtitle?: string;
  icon: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}>) {
  return (
    <Paper withBorder radius="lg" p={0} bg="white" style={{ overflow: 'hidden' }}>
      <Group p="md" justify="space-between" wrap="nowrap" gap="sm">
        <Group gap="sm" wrap="nowrap">
          <ThemeIcon variant="light" radius="md" size={34}>
            {icon}
          </ThemeIcon>
          <div>
            <Text size="sm" fw={700}>
              {title}
            </Text>
            {subtitle && (
              <Text size="xs" c="dimmed">
                {subtitle}
              </Text>
            )}
          </div>
        </Group>
        {action}
      </Group>
      <Divider />
      {children}
    </Paper>
  );
}

export function ReturnInfoCard({
  ret,
  onInvoice,
}: Readonly<{ ret: SaleReturn; onInvoice: () => void }>) {
  const { t } = useTranslation('salesReturns');
  const field = (label: string, value: ReactNode) => (
    <Stack gap={3} p="md">
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text size="sm" fw={600} style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
        {value || '—'}
      </Text>
    </Stack>
  );
  return (
    <ReturnSection
      title={t('detail.infoTitle')}
      subtitle={t('detail.infoSubtitle')}
      icon={<IconInfoCircle size={18} />}
    >
      <Grid gutter={0}>
        <Grid.Col span={{ base: 12, sm: 6 }}>
          {field(t('detail.customer'), ret.customer?.displayName)}
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 6 }}>
          {field(
            t('detail.sourceInvoice'),
            <Anchor component="button" type="button" size="sm" fw={700} onClick={onInvoice}>
              {ret.saleNumber}
            </Anchor>
          )}
        </Grid.Col>
      </Grid>
      <Divider />
      <Grid gutter={0}>
        <Grid.Col span={{ base: 12, sm: 6 }}>{field(t('form.reason'), ret.reason)}</Grid.Col>
        <Grid.Col span={{ base: 12, sm: 6 }}>
          {field(t('detail.settlement'), t(`settlement.${ret.settlement}`))}
        </Grid.Col>
      </Grid>
      {ret.memo && (
        <>
          <Divider />
          {field(t('detail.memo'), ret.memo)}
        </>
      )}
    </ReturnSection>
  );
}

export function ReturnSummaryCard({ ret }: Readonly<{ ret: SaleReturn }>) {
  const { t } = useTranslation('salesReturns');
  const row = (label: string, amount: number) => (
    <Group key={label} justify="space-between" gap="sm">
      <Text size="sm">{label}</Text>
      <Text size="sm" fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
        {formatIDR(amount)}
      </Text>
    </Group>
  );
  return (
    <ReturnSection
      title={t('detail.summaryTitle')}
      subtitle={t('detail.summarySubtitle')}
      icon={<IconCalculator size={18} />}
    >
      <Stack p="md" gap="xs">
        {row(t('form.totals.subtotal'), ret.amount)}
        {ret.discountAmount > 0 && row(t('detail.discount'), -ret.discountAmount)}
        {ret.taxAmount > 0 && row(t('detail.tax'), ret.taxAmount)}
        {ret.withholdingAmount > 0 && row(t('detail.withholding'), -ret.withholdingAmount)}
      </Stack>
      <Box p="md" bg="primary.0">
        <Group justify="space-between">
          <Text size="sm" fw={700}>
            {t('detail.total')}
          </Text>
          <Text fw={800} size="lg" c="primary.9">
            {formatIDR(ret.finalAmount)}
          </Text>
        </Group>
      </Box>
    </ReturnSection>
  );
}

export function ReturnOtherInfoCard({ ret }: Readonly<{ ret: SaleReturn }>) {
  const { t } = useTranslation('salesReturns');
  return (
    <ReturnSection title={t('detail.otherInfo')} icon={<IconInfoCircle size={18} />}>
      <Stack p="md" gap="sm">
        <div>
          <Text size="xs" c="dimmed">
            {t('detail.createdAt')}
          </Text>
          <Text size="sm">{formatDateTime(ret.createdAt)}</Text>
        </div>
        {ret.updatedAt && ret.updatedAt !== ret.createdAt && (
          <div>
            <Text size="xs" c="dimmed">
              {t('detail.updatedAt')}
            </Text>
            <Text size="sm">{formatDateTime(ret.updatedAt)}</Text>
          </div>
        )}
      </Stack>
    </ReturnSection>
  );
}
