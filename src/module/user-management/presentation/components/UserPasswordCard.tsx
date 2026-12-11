import { Alert, Collapse, Stack, Switch } from '@mantine/core';
import { IconInfoCircle, IconKey } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { FormCard } from '@/module/user-management/presentation/components/FormCard';
import { PasswordField } from '@/module/user-management/presentation/components/PasswordField';

type Props = {
  mode: 'add' | 'edit';
  password: string;
  resetPassword: boolean;
  error?: string;
  onPasswordChange: (value: string) => void;
  onResetPasswordChange: (value: boolean) => void;
};

export function UserPasswordCard({
  mode,
  password,
  resetPassword,
  error,
  onPasswordChange,
  onResetPasswordChange,
}: Readonly<Props>) {
  const { t } = useTranslation('userManagement');

  return (
    <FormCard
      icon={IconKey}
      title={t('userForm.passwordTitle')}
      subtitle={t(mode === 'add' ? 'userForm.passwordSubtitle' : 'userForm.passwordEditSubtitle')}
    >
      {mode === 'add' ? (
        <PasswordField
          value={password}
          label={t('userForm.password')}
          error={error}
          onChange={onPasswordChange}
        />
      ) : (
        <Stack gap="sm">
          <Switch
            label={t('userForm.resetToggle')}
            checked={resetPassword}
            onChange={(event) => onResetPasswordChange(event.currentTarget.checked)}
          />
          <Collapse in={resetPassword}>
            <Stack gap="sm">
              <Alert color="yellow" variant="light" icon={<IconInfoCircle size={18} />}>
                {t('userForm.resetWarning')}
              </Alert>
              <PasswordField
                value={password}
                label={t('userForm.passwordNew')}
                error={error}
                onChange={onPasswordChange}
              />
            </Stack>
          </Collapse>
        </Stack>
      )}
    </FormCard>
  );
}
