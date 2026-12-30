import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Grid,
  Group,
  Paper,
  SegmentedControl,
  Skeleton,
  Stack,
  Text,
} from '@mantine/core';
import {
  IconArrowsLeftRight,
  IconEye,
  IconHash,
  IconInfoCircle,
  IconLock,
} from '@tabler/icons-react';
import { DetailCardHeader } from '@/components/DetailCardHeader/DetailCardHeader';
import { NumberInput } from '@/components/NumberInput/NumberInput';
import { UnsavedChangesGuard } from '@/components/UnsavedChangesGuard';
import { formatSignedMoneyAt } from '@/utils/formatMoney';
import SettingsLayout from '@/module/settings/presentation/components/SettingsLayout';
import { useTranslation } from '@/i18n';
import {
  useGeneralSettings,
  useUpdateGeneralSettings,
} from '@/module/settings/presentation/hooks/useGeneralSettings';
import { useDecimalPrecision } from '@/module/settings/presentation/hooks/useDecimalPrecision';
import type { NegativeNumberFormat } from '@/module/settings/domain/settingTypes';

const previewAmount = -1459200.5678;

export default function GeneralSettingPage() {
  const { t, currentLanguage } = useTranslation('settings');
  const general = useGeneralSettings();
  const decimalPrecision = useDecimalPrecision();
  const updateGeneral = useUpdateGeneralSettings();
  const [negativeFormat, setNegativeFormat] = useState<NegativeNumberFormat>('parentheses');
  const [amount, setAmount] = useState<number>(previewAmount);
  const [previewPrecision, setPreviewPrecision] = useState<string | null>(null);
  const activePreviewPrecision = previewPrecision ?? String(decimalPrecision);
  const changed = negativeFormat !== (general.data?.negativeNumberFormat ?? 'parentheses');

  useEffect(() => {
    if (general.data?.negativeNumberFormat) {
      setNegativeFormat(general.data.negativeNumberFormat);
    }
  }, [general.data?.negativeNumberFormat]);

  return (
    <SettingsLayout title={t('generalTitle')} description={t('generalDescription')}>
      <UnsavedChangesGuard
        when={() => changed}
        title={t('generalLeave.title')}
        body={t('generalLeave.body')}
        leaveLabel={t('generalLeave.confirm')}
        stayLabel={t('generalLeave.stay')}
      />
      <Alert color="blue" variant="light" icon={<IconLock size={18} />}>
        {t('precisionLockedReason')}
      </Alert>
      <Grid gutter="lg" align="flex-start">
        <Grid.Col span={{ base: 12, xl: 8 }}>
          <Stack gap="lg">
            <Paper withBorder radius="lg" p={0} bg="white" style={{ overflow: 'hidden' }}>
              <Box
                px="lg"
                py="md"
                style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}
              >
                <DetailCardHeader
                  icon={<IconHash size={18} stroke={1.8} />}
                  title={t('decimalPrecision')}
                  subtitle={t('decimalPrecisionDescription')}
                  mb={0}
                />
              </Box>
              <Stack p="lg" gap="md">
                <SegmentedControl
                  aria-label={t('decimalPrecision')}
                  data={[0, 2, 3, 4].map((digits) => ({
                    value: String(digits),
                    label: t('precisionValue', { count: digits }),
                  }))}
                  value={String(decimalPrecision)}
                  disabled
                  fullWidth
                />
              </Stack>
            </Paper>

            <Paper withBorder radius="lg" p={0} bg="white" style={{ overflow: 'hidden' }}>
              <Box
                px="lg"
                py="md"
                style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}
              >
                <DetailCardHeader
                  icon={<IconArrowsLeftRight size={18} stroke={1.8} />}
                  title={t('negativeFormatTitle')}
                  subtitle={t('negativeFormatDescription')}
                  mb={0}
                />
              </Box>
              <Stack p="lg" gap="md">
                {general.isPending ? (
                  <Skeleton height={40} />
                ) : general.isError ? (
                  <Alert color="red" icon={<IconInfoCircle size={18} />}>
                    {t('loadGeneralError')}
                  </Alert>
                ) : (
                  <SegmentedControl
                    aria-label={t('negativeFormatTitle')}
                    data={[
                      { value: 'parentheses', label: t('negativeFormatParentheses') },
                      { value: 'minus', label: t('negativeFormatMinus') },
                    ]}
                    value={negativeFormat}
                    onChange={(value) => setNegativeFormat(value as NegativeNumberFormat)}
                    fullWidth
                  />
                )}
              </Stack>
            </Paper>
          </Stack>
        </Grid.Col>

        <Grid.Col span={{ base: 12, xl: 4 }}>
          <Paper
            withBorder
            radius="lg"
            p={0}
            bg="white"
            pos={{ base: 'static', xl: 'sticky' }}
            top={20}
            style={{ overflow: 'hidden' }}
          >
            <Box px="lg" py="md" style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}>
              <DetailCardHeader
                icon={<IconEye size={18} stroke={1.8} />}
                title={t('previewTitle')}
                subtitle={t('previewDescription')}
                mb={0}
              />
            </Box>
            <Stack p="lg" gap="md">
              <SegmentedControl
                aria-label={t('previewPrecision')}
                data={[0, 2, 3, 4].map((digits) => ({
                  value: String(digits),
                  label: t('precisionValue', { count: digits }),
                }))}
                value={activePreviewPrecision}
                onChange={setPreviewPrecision}
                fullWidth
              />
              <NumberInput
                label={t('sampleAmount')}
                value={amount}
                onChange={(value) => setAmount(Number(value) || 0)}
                decimalScale={4}
                thousandSeparator={currentLanguage === 'id' ? '.' : ','}
                decimalSeparator={currentLanguage === 'id' ? ',' : '.'}
              />
              <Box
                aria-live="polite"
                p="md"
                bg="gray.0"
                style={{ border: '1px solid var(--mantine-color-gray-3)', borderRadius: 8 }}
              >
                <Text fz="sm" fw={600} c="dimmed">
                  {t('formattedResult')}
                </Text>
                <Text fz="xl" fw={700} c="primary.8" style={{ overflowWrap: 'anywhere' }}>
                  {formatSignedMoneyAt(amount, Number(activePreviewPrecision), negativeFormat)}
                </Text>
                <Text fz="xs" c="dimmed" mt="xs">
                  {t('previewOnly')}
                </Text>
              </Box>
            </Stack>
          </Paper>
        </Grid.Col>

        {changed && (
          <Grid.Col span={12}>
            <Paper
              withBorder
              radius="md"
              p="sm"
              bg="white"
              pos="sticky"
              bottom={0}
              style={{ zIndex: 'var(--jurnal-z-sticky)' }}
            >
              <Group justify="flex-end" gap="xs">
                <Button
                  variant="default"
                  disabled={updateGeneral.isPending}
                  onClick={() =>
                    setNegativeFormat(general.data?.negativeNumberFormat ?? 'parentheses')
                  }
                >
                  {t('company.actions.discard')}
                </Button>
                <Button
                  onClick={() => updateGeneral.mutate({ negativeNumberFormat: negativeFormat })}
                  loading={updateGeneral.isPending}
                >
                  {t('company.actions.save')}
                </Button>
              </Group>
            </Paper>
          </Grid.Col>
        )}
      </Grid>
    </SettingsLayout>
  );
}
