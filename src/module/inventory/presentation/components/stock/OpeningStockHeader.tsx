import { Paper, Group, Text, ThemeIcon, Button, ActionIcon, Badge } from '@mantine/core';
import { IconPackage, IconPrinter, IconBan } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type {
  OpeningDocument,
  decideOpening,
} from '@/module/inventory/infrastructure/openingStockApi';
import { dateFormatV1 } from '@/utils/formatDate';

const STATUS_COLORS = {
  pending: { bg: 'var(--mantine-color-orange-1)', color: 'var(--mantine-color-orange-9)' },
  posted: { bg: 'var(--mantine-color-teal-2)', color: 'var(--mantine-color-teal-9)' },
  rejected: { bg: 'var(--mantine-color-red-1)', color: 'var(--mantine-color-red-9)' },
  void: { bg: 'var(--mantine-color-gray-1)', color: 'var(--jurnal-color-text-primary)' },
} as const;

export function Status({ doc }: { doc: OpeningDocument }) {
  const { t } = useTranslation('stockMovements');
  return (
    <Badge
      size="sm"
      variant="light"
      radius={4}
      tt="none"
      h={18}
      px={8}
      fz={10}
      fw={700}
      bg={STATUS_COLORS[doc.status].bg}
      c={STATUS_COLORS[doc.status].color}
    >
      {t(`openingStock.${doc.status}`)}
    </Badge>
  );
}

export function OpeningStockHeader({
  doc,
  remove,
  approve,
  open,
}: {
  doc: OpeningDocument;
  remove?: boolean;
  approve?: boolean;
  open: (action: Parameters<typeof decideOpening>[1]) => void;
}) {
  const { t } = useTranslation('stockMovements');
  const pending = doc.status === 'pending';
  return (
    <>
      {' '}
      <Paper withBorder radius="lg" bg="white" p={20}>
        <Group justify="space-between" gap="sm">
          <Group gap="md" wrap="nowrap">
            <ThemeIcon size={44} radius="md" variant="light" color="primary">
              <IconPackage size={22} stroke={1.8} />
            </ThemeIcon>
            <div>
              <Group gap={8}>
                <Text component="h1" m={0} fz={20} lh="28px" fw={700}>
                  {doc.number}
                </Text>
                <Status doc={doc} />
              </Group>
              <Text size="xs" c="dimmed" mt={3}>
                {[
                  t('openingStock.title'),
                  dateFormatV1(doc.date, 'D MMM YYYY'),
                  doc.warehouse,
                ].join(' · ')}
              </Text>
            </div>
          </Group>
          <Group gap={8} ml="auto" justify="end" className="opening-actions">
            <Button
              size="sm"
              h={36}
              radius={8}
              fw={600}
              fz={14}
              variant="default"
              c="var(--jurnal-color-text-primary)"
              styles={{ root: { borderColor: 'var(--jurnal-color-border-subtle)' } }}
              leftSection={<IconPrinter size={16} />}
              onClick={() => window.print()}
            >
              {t('openingStock.print')}
            </Button>
            {remove && pending && (
              <ActionIcon
                size={32}
                variant="subtle"
                color="var(--jurnal-color-danger-strong)"
                aria-label={`${t('openingStock.withdraw')} ${doc.number}`}
                title={t('openingStock.withdraw')}
                onClick={() => open('withdraw')}
              >
                <IconBan size={16} />
              </ActionIcon>
            )}
            {remove && doc.status === 'posted' && (
              <Button
                size="sm"
                h={36}
                radius={8}
                fw={600}
                fz={14}
                variant="light"
                color="var(--jurnal-color-danger-strong)"
                onClick={() => open('cancel')}
              >
                {t('openingStock.cancel')}
              </Button>
            )}
            {approve && pending && (
              <>
                <Button
                  size="sm"
                  h={36}
                  radius={8}
                  fw={600}
                  fz={14}
                  variant="light"
                  color="var(--jurnal-color-danger-strong)"
                  onClick={() => open('reject')}
                >
                  {t('openingStock.reject')}
                </Button>
                <Button
                  size="sm"
                  h={36}
                  radius={8}
                  fw={600}
                  fz={14}
                  color="primary"
                  onClick={() => open('approve')}
                >
                  {t('openingStock.approve')}
                </Button>
              </>
            )}
          </Group>
        </Group>
      </Paper>
      <style>
        {
          '@media print { .opening-actions, .mantine-AppShell-navbar, .mantine-AppShell-header { display:none!important } }'
        }
      </style>
    </>
  );
}
