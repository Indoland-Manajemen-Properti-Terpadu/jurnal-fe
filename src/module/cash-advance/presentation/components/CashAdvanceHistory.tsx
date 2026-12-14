import { Group, Paper, Stack, Text, ThemeIcon, Timeline } from '@mantine/core';
import { IconHistory } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { CashAdvance } from '@/module/cash-advance/domain/cashAdvance';

export const CashAdvanceHistory = ({ events }: { events: CashAdvance['history'] }) => {
  const { t, currentLanguage } = useTranslation('cashAdvance');
  if (events.length === 0) return null;

  return (
    <Paper withBorder radius="lg" p={{ base: 'md', sm: 'lg' }}>
      <Stack gap="md">
        <Group gap="sm" wrap="nowrap">
          <ThemeIcon size={34} radius="md" color="primary" variant="light">
            <IconHistory size={19} />
          </ThemeIcon>
          <Text fw={600}>{t('history')}</Text>
        </Group>
        <Timeline active={events.length} bulletSize={12} lineWidth={2} color="primary">
          {events.map((event, index) => {
            const note = event.action === 'CREATED' ? '' : event.note;
            return (
              <Timeline.Item
                key={`${event.action}-${index}`}
                title={t(`events.${event.action}`, { defaultValue: event.action })}
              >
                <Stack gap={4} mt={4}>
                  <Group gap="xs" wrap="wrap">
                    <Text size="xs" c="dimmed">
                      {event.at
                        ? new Date(event.at).toLocaleString(
                            currentLanguage === 'en' ? 'en-US' : 'id-ID'
                          )
                        : '—'}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {event.by?.name || '—'}
                    </Text>
                  </Group>
                  {note && <Text size="sm">{note}</Text>}
                </Stack>
              </Timeline.Item>
            );
          })}
        </Timeline>
      </Stack>
    </Paper>
  );
};
