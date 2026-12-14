import { useState } from 'react';
import { Alert, Button, Group, SimpleGrid, TextInput } from '@mantine/core';
import { IconInfoCircle, IconUser } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import {
  isProfileDirty,
  validatePersonalInfo,
  type PersonalInfoError,
  type Profile,
  type UpdateProfileInput,
} from '../../domain/profile';
import { SectionCard } from './SectionCard';

type AccountTabProps = {
  user: Profile;
  /** Name and email can only be changed by someone who may update users. */
  canEdit: boolean;
  isSaving: boolean;
  onSubmit: (input: UpdateProfileInput) => void;
};

export function AccountTab({ user, canEdit, isSaving, onSubmit }: Readonly<AccountTabProps>) {
  const { t } = useTranslation('profile');
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [touched, setTouched] = useState(false);

  const error: PersonalInfoError | null = validatePersonalInfo(name, email);
  const dirty = isProfileDirty(user, name, email);
  const readOnlyInputStyles = !canEdit
    ? { input: { backgroundColor: 'var(--mantine-color-gray-0)' } }
    : undefined;

  const save = () => {
    setTouched(true);
    if (error || !dirty) return;
    onSubmit({ id: user.id, name, email });
  };

  const reset = () => {
    setName(user.name);
    setEmail(user.email);
    setTouched(false);
  };

  return (
    <SectionCard
      icon={IconUser}
      title={t('account.personalTitle')}
      subtitle={t('account.personalSubtitle')}
      footer={
        canEdit ? (
          <Group justify="flex-end" gap="md">
            <Button variant="default" onClick={reset} disabled={!dirty || isSaving}>
              {t('account.reset')}
            </Button>
            <Button onClick={save} loading={isSaving} disabled={!dirty}>
              {isSaving ? t('account.saving') : t('account.save')}
            </Button>
          </Group>
        ) : undefined
      }
    >
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        <TextInput
          label={t('account.name')}
          placeholder={t('account.namePlaceholder')}
          value={name}
          readOnly={!canEdit}
          withAsterisk={canEdit}
          styles={readOnlyInputStyles}
          onChange={(event) => setName(event.currentTarget.value)}
          error={touched && error === 'nameEmpty' ? t('account.nameEmpty') : undefined}
        />
        <TextInput
          label={t('account.email')}
          placeholder={t('account.emailPlaceholder')}
          type="email"
          value={email}
          readOnly={!canEdit}
          withAsterisk={canEdit}
          styles={readOnlyInputStyles}
          onChange={(event) => setEmail(event.currentTarget.value)}
          error={touched && error === 'emailInvalid' ? t('account.emailInvalid') : undefined}
        />
      </SimpleGrid>

      {!canEdit && (
        <Alert color="blue" variant="light" radius="md" icon={<IconInfoCircle size={18} />}>
          {t('account.readOnlyNote')}
        </Alert>
      )}
    </SectionCard>
  );
}
