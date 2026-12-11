import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Divider,
  Grid,
  Group,
  NumberInput,
  Paper,
  SegmentedControl,
  Skeleton,
  Stack,
  Text,
} from '@mantine/core';
import { IconInfoCircle, IconLock } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { UnsavedChangesGuard } from '@/components/UnsavedChangesGuard';
import { formatSignedMoneyAt } from '@/utils/formatMoney';
import SettingsLayout from '@/module/settings/presentation/components/SettingsLayout';
import {
  useGeneralSettings,
  useUpdateGeneralSettings,
} from '@/module/settings/presentation/hooks/useGeneralSettings';
import type { NegativeNumberFormat } from '@/module/settings/domain/settingTypes';

const previewAmount = -1459200.5678;

export default function GeneralSettingPage() {
  const { t, currentLanguage } = useTranslation('settings');
  const general = useGeneralSettings();
  const updateGeneral = useUpdateGeneralSettings();
  const [negativeFormat, setNegativeFormat] = useState<NegativeNumberFormat>('parentheses');
  const [previewPrecision, setPreviewPrecision] = useState('2');
  const [amount, setAmount] = useState<number>(previewAmount);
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
      <Grid gutter="lg" align="flex-start">
        <Grid.Col span={{ base: 12, xl: 8 }}>
          <Paper withBorder radius="lg" p={{ base: 'md', sm: 'lg' }} bg="white">
            <Stack gap="lg">
              <div>
                <Text fw={700} fz="lg">
                  {t('currentPrecision')}
                </Text>
                <Text c="dimmed" fz="sm">
                  {t('currentPrecisionDescription')}
                </Text>
              </div>
              {general.isPending ? (
                <Skeleton height={48} width={170} />
              ) : general.isError ? (
                <Alert color="red" icon={<IconInfoCircle size={18} />}>
                  {t('loadGeneralError')}
                </Alert>
              ) : (
                <Text fw={750} fz="xl" c="primary.8">
                  {t('precisionValue', { count: general.data?.decimalPrecision ?? 0 })}
                </Text>
              )}
              <Alert color="blue" variant="light" icon={<IconLock size={18} />}>
                {t('precisionLockedReason')}
              </Alert>
              <Divider />

              <div>
                <Text fw={700} fz="lg">
                  {t('negativeFormatTitle')}
                </Text>
                <Text c="dimmed" fz="sm">
                  {t('negativeFormatDescription')}
                </Text>
              </div>

              {general.isPending ? (
                <Skeleton height={40} />
              ) : general.isError ? (
                <Alert color="red" icon={<IconInfoCircle size={18} />}>
                  {t('loadGeneralError')}
                </Alert>
              ) : (
                <Stack gap="md">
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
                  <Text fz="sm" c="dimmed">
                    <Text span fw={700} c="dark.8">
                      {negativeFormat === 'minus' ? '-Rp 1.459.200,57' : '(Rp 1.459.200,57)'}
                    </Text>
                  </Text>
                </Stack>
              )}
            </Stack>
          </Paper>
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
              <Text fw={700} fz="lg">
                {t('previewTitle')}
              </Text>
              <Text c="dimmed" fz="sm">
                {t('previewDescription')}
              </Text>
            </Box>
            <Stack p="lg" gap="md">
              <SegmentedControl
                aria-label={t('previewPrecision')}
                data={[0, 2, 3, 4].map((digits) => ({
                  value: String(digits),
                  label: t('precisionValue', { count: digits }),
                }))}
                value={previewPrecision}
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
                  {formatSignedMoneyAt(amount, Number(previewPrecision), negativeFormat)}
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
