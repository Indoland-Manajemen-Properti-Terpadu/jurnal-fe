import { useQuery } from '@tanstack/react-query';
import {
  Box,
  Button,
  Container,
  Divider,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core';
import {
  IconCircleCheck,
  IconFileCertificate,
  IconRosetteDiscountCheckOff,
} from '@tabler/icons-react';
import { useParams } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import {
  getPurchaseSignature,
  SignatureNotFoundError,
} from '@/module/purchases/infrastructure/purchaseSignatureApi';

export default function PurchaseSignaturePage() {
  const { token } = useParams<{ token: string }>();
  const { t, currentLanguage } = useTranslation('purchases');
  const query = useQuery({
    queryKey: ['public-purchase-signature', token],
    queryFn: () => getPurchaseSignature(token as string),
    enabled: Boolean(token),
    retry: false,
  });
  const dateTime = query.data?.at
    ? new Intl.DateTimeFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
        dateStyle: 'long',
        timeStyle: 'short',
        timeZone: 'Asia/Jakarta',
      }).format(new Date(query.data.at))
    : '';

  return (
    <Box bg="gray.0" mih="100vh" py={{ base: 'xl', sm: 64 }}>
      <Container size={640}>
        <Stack gap="lg">
          <Group gap="sm">
            <ThemeIcon color="primary" size={42} radius="md">
              <IconFileCertificate size={23} />
            </ThemeIcon>
            <div>
              <Text size="sm" c="dimmed">
                ProApps · Jurnal Accounting
              </Text>
              <Title order={2} size="h3">
                {t('signature.title')}
              </Title>
            </div>
          </Group>
          <Paper withBorder radius="lg" p={{ base: 'lg', sm: 'xl' }}>
            {query.isLoading ? (
              <Stack gap="md" aria-busy="true">
                <Skeleton height={36} width="65%" />
                <Skeleton height={90} />
                <Skeleton height={90} />
              </Stack>
            ) : query.isError || !query.data ? (
              <Stack align="center" ta="center" py="lg" gap="sm">
                <ThemeIcon size={52} radius="xl" variant="light" color="gray">
                  <IconRosetteDiscountCheckOff size={26} />
                </ThemeIcon>
                <Title order={3}>
                  {query.error instanceof SignatureNotFoundError
                    ? t('signature.notFound')
                    : t('signature.error')}
                </Title>
                <Text c="dimmed">
                  {query.error instanceof SignatureNotFoundError
                    ? t('signature.notFoundHint')
                    : t('signature.errorHint')}
                </Text>
                {!(query.error instanceof SignatureNotFoundError) && (
                  <Button variant="default" onClick={() => query.refetch()}>
                    {t('common.retry')}
                  </Button>
                )}
              </Stack>
            ) : (
              <Stack gap="lg">
                <Group align="flex-start" wrap="nowrap">
                  <ThemeIcon color="green" variant="light" size={42} radius="xl">
                    <IconCircleCheck size={24} />
                  </ThemeIcon>
                  <div>
                    <Title order={3}>{t('signature.verified')}</Title>
                    <Text c="dimmed" size="sm">
                      {t('signature.verifiedHint')}
                    </Text>
                  </div>
                </Group>
                <Divider />
                {(
                  [
                    ['number', query.data.number],
                    ['action', query.data.action],
                    ['name', query.data.name],
                    ['role', query.data.title],
                    ['at', dateTime],
                  ] as const
                ).map(([key, value]) => (
                  <Group key={key} justify="space-between" align="flex-start" gap="xs">
                    <Text c="dimmed" size="sm">
                      {t(`signature.${key}`)}
                    </Text>
                    <Text fw={600} size="sm" ta="right" maw="65%">
                      {value || '—'}
                    </Text>
                  </Group>
                ))}
                <Text size="xs" c="dimmed" mt="sm">
                  {t('signature.source')}
                </Text>
              </Stack>
            )}
          </Paper>
        </Stack>
      </Container>
    </Box>
  );
}
