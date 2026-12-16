import { Box, Skeleton, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconChevronRight } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { AuditLogEntry } from '@/module/dashboard/domain/dashboardTypes';
import styles from './Details.module.css';
import { DashboardPager, useDashboardPage } from './DashboardPager';
import { EmptyHint } from './EmptyHint';
import { timeFmtEn, timeFmtId } from './dashboardFormat';

/* ---------- Activity Feed ---------- */

export function ActivityFeed({
  items,
  loading,
  onOpen,
}: Readonly<{
  items: AuditLogEntry[];
  loading?: boolean;
  onOpen?: (a: AuditLogEntry) => void;
}>) {
  const { t, currentLanguage } = useTranslation('dashboard');

  const { rows, pager, setPage } = useDashboardPage(items, 5);
  const actionMeta: Record<string, string> = {
    CREATE: t('created'),
    UPDATE: t('updated'),
    DELETE: t('deleted'),
    VOID: t('voided'),
  };
  if (loading) {
    return (
      <Stack gap="xs">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} h={42} radius="md" />
        ))}
      </Stack>
    );
  }
  if (items.length === 0) return <EmptyHint text={t('activityEmpty')} />;
  const timeFormatter = currentLanguage === 'en' ? timeFmtEn : timeFmtId;

  return (
    <Stack gap="sm">
      <Box>
        <Box className={styles.auditHead}>
          <span>{t('journalNumber')}</span>
          <span>{t('activityAction')}</span>
          <span>{t('activityUser')}</span>
          <span>{t('activityTime')}</span>
        </Box>
        {rows.map((a) => {
          const meta = actionMeta[a.action] ?? a.action;
          const enabled = Boolean(a.journalId && a.action !== 'DELETE' && onOpen);
          return (
            <UnstyledButton
              key={a.id}
              disabled={!enabled}
              onClick={() => onOpen?.(a)}
              className={styles.auditRow}
            >
              <Text fw={600} size="sm" c={enabled ? 'primary' : undefined} truncate>
                #{a.transactionNumber ?? '—'}
              </Text>
              <Text size="sm">{meta}</Text>
              <Text size="sm" c="dimmed" truncate>
                {a.performedBy || '—'}
              </Text>
              <Text size="sm" c="dimmed">
                {a.createdAt ? timeFormatter.format(new Date(a.createdAt)) : '—'}
              </Text>
              {enabled && <IconChevronRight size={15} />}
            </UnstyledButton>
          );
        })}
      </Box>
      <DashboardPager {...pager} onChange={setPage} />
    </Stack>
  );
}
