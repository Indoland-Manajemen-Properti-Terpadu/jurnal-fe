import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Chip,
  Divider,
  Group,
  NumberInput,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { IconArrowDown, IconArrowUp, IconPlus, IconTrash } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import { useTranslation } from '@/i18n';
import { describeApiError } from '@/lib/http/apiError';
import type {
  ApprovalLevelInput,
  ApprovalRoleOption,
  ApprovalRuleStep,
} from '@/module/settings/infrastructure/approvalFlowApi';
import { useSaveApprovalRule } from '@/module/settings/presentation/hooks/useApprovalFlow';

interface ApprovalRuleEditorProps {
  item: ApprovalRuleStep;
  roles: ApprovalRoleOption[];
  canUpdate: boolean;
}

const MAX_LEVELS = 5;

const dateTimeLabel = (value: string | undefined, language: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'id-ID', {
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(date);
};

const levelsFromStep = (item: ApprovalRuleStep): ApprovalLevelInput[] =>
  item.rule.levels.map((level) => ({
    name: level.name,
    mode: level.mode,
    minAmount: item.step.supportsAmount ? level.minAmount : 0,
    roles: level.roles.map((role) => role.id),
  }));

export default function ApprovalRuleEditor({
  item,
  roles,
  canUpdate,
}: Readonly<ApprovalRuleEditorProps>) {
  const { t, currentLanguage } = useTranslation('settings');
  const saveRule = useSaveApprovalRule();
  const [draft, setDraft] = useState<ApprovalLevelInput[] | null>(null);
  const savedLevels = levelsFromStep(item);
  const levels = draft ?? savedLevels;
  const roleNames = new Map(roles.map((role) => [role.id, role.name]));
  const roleLabels = levels
    .flatMap((level) => level.roles)
    .map((roleId) => roleNames.get(roleId))
    .filter((name): name is string => Boolean(name));
  const validation = useMemo(() => {
    const roleValid = levels.every((level) => level.roles.length > 0);
    const nameValid = levels.every((level) => level.name.trim().length > 0);
    const thresholdValid =
      !item.step.supportsAmount ||
      levels.every((level, index) =>
        index === 0 ? level.minAmount === 0 : level.minAmount >= levels[index - 1].minAmount
      );
    return {
      isValid:
        levels.length > 0 &&
        levels.length <= MAX_LEVELS &&
        roleValid &&
        nameValid &&
        thresholdValid,
      roleValid,
      nameValid,
      thresholdValid,
    };
  }, [item.step.supportsAmount, levels]);
  const hasChanges = draft !== null && JSON.stringify(draft) !== JSON.stringify(savedLevels);
  const stepLabel = item.step.label.trim() || item.step.key;
  const errorMessage = (error: unknown) =>
    describeApiError(error, currentLanguage, {
      rejected: t('approvalFlow.errors.rejected'),
      forbidden: t('approvalFlow.errors.forbidden'),
      validation: t('approvalFlow.errors.validation'),
      unauthorized: t('approvalFlow.errors.forbidden'),
      notFound: t('approvalFlow.errors.notFound'),
      network: t('approvalFlow.errors.network'),
      generic: t('approvalFlow.errors.generic'),
    });

  useEffect(() => {
    setDraft(null);
  }, [item.rule.updatedAt]);

  const changeLevel = (index: number, patch: Partial<ApprovalLevelInput>) =>
    setDraft((current) => {
      const next = current ?? savedLevels;
      return next.map((level, levelIndex) =>
        levelIndex === index ? { ...level, ...patch } : level
      );
    });

  const reorderLevel = (index: number, nextIndex: number) =>
    setDraft((current) => {
      const next = [...(current ?? savedLevels)];
      const [level] = next.splice(index, 1);
      next.splice(nextIndex, 0, level);
      return next.map((entry, entryIndex) =>
        entryIndex === 0 ? { ...entry, minAmount: 0 } : entry
      );
    });

  const addLevel = () =>
    setDraft((current) => {
      const next = current ?? savedLevels;
      if (next.length >= MAX_LEVELS) return next;
      return [
        ...next,
        {
          name: '',
          mode: 'ANY',
          minAmount: item.step.supportsAmount ? (next[next.length - 1]?.minAmount ?? 0) : 0,
          roles: [],
        },
      ];
    });

  const removeLevel = (index: number) =>
    setDraft((current) => {
      const next = (current ?? savedLevels).filter((_, levelIndex) => levelIndex !== index);
      return next.map((level, levelIndex) =>
        levelIndex === 0 ? { ...level, minAmount: 0 } : level
      );
    });

  const save = () => {
    if (!validation.isValid || !hasChanges || !canUpdate) return;
    saveRule.mutate(
      {
        key: item.step.key,
        levels: levels.map((level, index) => ({
          ...level,
          name: level.name.trim(),
          minAmount: !item.step.supportsAmount || index === 0 ? 0 : Math.max(0, level.minAmount),
        })),
      },
      {
        onError: (error) =>
          notifications.show({
            color: 'red',
            title: t('notify.failure'),
            message: errorMessage(error),
          }),
      }
    );
  };

  const toggleApproval = (enabled: boolean) => {
    if (
      item.step.key !== 'PURCHASE_PAYMENT_VOUCHER' ||
      typeof item.step.enabled !== 'boolean' ||
      !canUpdate ||
      hasChanges
    ) {
      return;
    }

    saveRule.mutate(
      { key: item.step.key, levels: savedLevels, enabled },
      {
        onError: (error) =>
          notifications.show({
            color: 'red',
            title: t('notify.failure'),
            message: errorMessage(error),
          }),
      }
    );
  };

  return (
    <Paper withBorder radius="md" bg="white">
      <Stack gap={0}>
        <Group justify="space-between" align="flex-start" p="md">
          <Stack gap={4}>
            <Text fw={700}>{stepLabel}</Text>
            <Text size="xs" c="dimmed">
              {item.step.supportsAmount
                ? t('approvalFlow.amountHint')
                : t('approvalFlow.sequenceHint')}
            </Text>
          </Stack>
          <Text size="xs" c="dimmed">
            {dateTimeLabel(item.rule.updatedAt, currentLanguage)}
          </Text>
        </Group>
        <Divider />
        <Stack p="md" gap="md">
          {item.step.key === 'PURCHASE_PAYMENT_VOUCHER' &&
            typeof item.step.enabled === 'boolean' && (
              <Paper withBorder radius="md" p="sm">
                <Group justify="space-between" align="center" wrap="wrap">
                  <Stack gap={2}>
                    <Text fw={600} size="sm">
                      {t('approvalFlow.pvApprovalTitle')}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {hasChanges
                        ? t('approvalFlow.pvToggleSaveChangesFirst')
                        : t('approvalFlow.pvApprovalDescription')}
                    </Text>
                  </Stack>
                  <Switch
                    checked={item.step.enabled}
                    aria-label={t('approvalFlow.pvApprovalTitle')}
                    label={
                      item.step.enabled
                        ? t('approvalFlow.pvApprovalEnabled')
                        : t('approvalFlow.pvApprovalDisabled')
                    }
                    disabled={!canUpdate || hasChanges || saveRule.isPending}
                    onChange={(event) => toggleApproval(event.currentTarget.checked)}
                  />
                </Group>
              </Paper>
            )}
          {!canUpdate && <Alert color="blue" title={t('approvalFlow.readOnly')} />}

          {levels.map((level, index) => (
            <Paper key={`${item.step.key}-${index}`} withBorder radius="md" p="md">
              <Stack gap="sm">
                <Group justify="space-between" align="center" wrap="wrap">
                  <Group gap="xs">
                    <Badge variant="light" color="primary">
                      {t('approvalFlow.levelNumber', { count: index + 1 })}
                    </Badge>
                    {item.step.supportsAmount && index === 0 && (
                      <Text size="xs" c="dimmed">
                        {t('approvalFlow.firstLevel')}
                      </Text>
                    )}
                  </Group>
                  {canUpdate && (
                    <Group gap={4}>
                      <Button
                        variant="subtle"
                        color="gray"
                        size="xs"
                        leftSection={<IconArrowUp size={14} />}
                        disabled={index === 0}
                        onClick={() => reorderLevel(index, index - 1)}
                      >
                        {t('approvalFlow.moveUp')}
                      </Button>
                      <Button
                        variant="subtle"
                        color="gray"
                        size="xs"
                        leftSection={<IconArrowDown size={14} />}
                        disabled={index === levels.length - 1}
                        onClick={() => reorderLevel(index, index + 1)}
                      >
                        {t('approvalFlow.moveDown')}
                      </Button>
                      <Button
                        variant="subtle"
                        color="red"
                        size="xs"
                        leftSection={<IconTrash size={14} />}
                        disabled={levels.length <= 1}
                        onClick={() => removeLevel(index)}
                      >
                        {t('approvalFlow.removeLevel')}
                      </Button>
                    </Group>
                  )}
                </Group>

                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                  <TextInput
                    label={t('approvalFlow.levelName')}
                    placeholder={t('approvalFlow.levelPlaceholder', { count: index + 1 })}
                    maxLength={60}
                    value={level.name}
                    disabled={!canUpdate}
                    error={
                      hasChanges && !level.name.trim() ? t('approvalFlow.levelRequired') : undefined
                    }
                    onChange={(event) => changeLevel(index, { name: event.currentTarget.value })}
                  />
                  <Select
                    label={t('approvalFlow.mode')}
                    description={
                      level.mode === 'ALL'
                        ? t('approvalFlow.modeAllHint')
                        : t('approvalFlow.modeAnyHint')
                    }
                    data={[
                      { value: 'ANY', label: t('approvalFlow.modeAny') },
                      { value: 'ALL', label: t('approvalFlow.modeAll') },
                    ]}
                    value={level.mode}
                    disabled={!canUpdate}
                    allowDeselect={false}
                    onChange={(value) =>
                      changeLevel(index, { mode: value === 'ALL' ? 'ALL' : 'ANY' })
                    }
                  />
                  {item.step.supportsAmount && index > 0 && (
                    <NumberInput
                      label={t('approvalFlow.startsAt')}
                      min={0}
                      decimalScale={0}
                      thousandSeparator={currentLanguage === 'en' ? ',' : '.'}
                      decimalSeparator={currentLanguage === 'en' ? '.' : ','}
                      value={level.minAmount}
                      disabled={!canUpdate}
                      error={
                        !validation.thresholdValid ? t('approvalFlow.thresholdOrder') : undefined
                      }
                      onChange={(value) =>
                        changeLevel(index, { minAmount: typeof value === 'number' ? value : 0 })
                      }
                    />
                  )}
                </SimpleGrid>

                <Stack gap={4}>
                  <Text fw={600} size="sm">
                    {t('approvalFlow.approvers')}
                  </Text>
                  <Chip.Group
                    multiple
                    value={level.roles}
                    onChange={(value) => changeLevel(index, { roles: value })}
                  >
                    <Group gap="xs">
                      {roles.map((role) => (
                        <Tooltip
                          key={role.id}
                          label={role.description}
                          disabled={!role.description}
                          multiline
                          w={280}
                        >
                          <Chip value={role.id} disabled={!canUpdate} variant="outline">
                            {role.name}
                          </Chip>
                        </Tooltip>
                      ))}
                    </Group>
                  </Chip.Group>
                  {hasChanges && level.roles.length === 0 && (
                    <Text size="xs" c="red">
                      {t('approvalFlow.roleRequired')}
                    </Text>
                  )}
                </Stack>
              </Stack>
            </Paper>
          ))}

          {item.step.supportsAmount && !validation.thresholdValid && (
            <Alert color="red" title={t('approvalFlow.thresholdOrder')} />
          )}
          {canUpdate && levels.length < MAX_LEVELS && (
            <Button variant="light" leftSection={<IconPlus size={16} />} onClick={addLevel}>
              {t('approvalFlow.addLevel')}
            </Button>
          )}

          <Alert color="blue" variant="light" title={t('approvalFlow.accessHintTitle')}>
            {roleLabels.length > 0
              ? t('approvalFlow.accessHint', {
                  roles: [...new Set(roleLabels)].join(', '),
                  workflow: stepLabel,
                })
              : t('approvalFlow.accessHintEmpty', { workflow: stepLabel })}
            <Text size="xs" mt="xs">
              {t('approvalFlow.superAdminAlways')}
            </Text>
          </Alert>

          {canUpdate && (
            <Group justify="flex-end">
              <Button variant="default" disabled={!hasChanges} onClick={() => setDraft(null)}>
                {t('approvalFlow.cancel')}
              </Button>
              <Button
                loading={saveRule.isPending}
                disabled={!hasChanges || !validation.isValid}
                onClick={save}
              >
                {t('approvalFlow.save')}
              </Button>
            </Group>
          )}
        </Stack>
      </Stack>
    </Paper>
  );
}
