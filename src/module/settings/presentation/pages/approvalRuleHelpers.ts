import type {
  ApprovalLevelInput,
  ApprovalRuleStep,
} from '@/module/settings/infrastructure/approvalFlowApi';

export const MAX_LEVELS = 5;

export const dateTimeLabel = (value: string | undefined, language: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'id-ID', {
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(date);
};

export const levelsFromStep = (item: ApprovalRuleStep): ApprovalLevelInput[] =>
  item.rule.levels.map((level) => ({
    name: level.name,
    mode: level.mode,
    minAmount: item.step.supportsAmount ? level.minAmount : 0,
    roles: level.roles.map((role) => role.id),
  }));

export const validateApprovalLevels = (levels: ApprovalLevelInput[], supportsAmount: boolean) => {
  const roleValid = levels.every((level) => level.roles.length > 0);
  const nameValid = levels.every((level) => level.name.trim().length > 0);
  const thresholdValid =
    !supportsAmount ||
    levels.every((level, index) =>
      index === 0 ? level.minAmount === 0 : level.minAmount >= levels[index - 1].minAmount
    );
  return {
    isValid:
      levels.length > 0 && levels.length <= MAX_LEVELS && roleValid && nameValid && thresholdValid,
    roleValid,
    nameValid,
    thresholdValid,
  };
};
