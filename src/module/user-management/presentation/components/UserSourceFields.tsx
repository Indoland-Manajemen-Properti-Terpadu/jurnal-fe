import { useEffect, useState } from 'react';
import { Alert, Badge, SegmentedControl, Select, Stack, TextInput } from '@mantine/core';
import { IconUser } from '@tabler/icons-react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@/i18n';
import type {
  ManagedUser,
  ProappsUserOption,
  UserSource,
} from '@/module/user-management/domain/userTypes';
import { fetchProappsUsers } from '@/module/user-management/infrastructure/userApi';
import { userApiMessage } from '@/module/user-management/infrastructure/apiError';
import { userManagementKeys } from '@/module/user-management/presentation/hooks/userManagementKeys';
import { FormCard } from './FormCard';
import { ReadOnlyField } from './ReadOnlyField';

interface Props {
  source: UserSource;
  proappsUserId: string;
  name: string;
  email: string;
  linkedUser?: ManagedUser;
  canRead: boolean;
  readOnly: boolean;
  errors: { proapps?: string; name?: string; email?: string };
  onSourceChange: (source: UserSource) => void;
  onProappsUserChange: (id: string) => void;
  onNameChange: (name: string) => void;
  onEmailChange: (email: string) => void;
}

export function UserSourceFields({
  source,
  proappsUserId,
  name,
  email,
  linkedUser,
  canRead,
  readOnly,
  errors,
  onSourceChange,
  onProappsUserChange,
  onNameChange,
  onEmailChange,
}: Readonly<Props>) {
  const { t } = useTranslation('userManagement');
  const [search, setSearch] = useState('');
  const [debounced, setDebounced] = useState('');
  const [selectedOption, setSelectedOption] = useState<ProappsUserOption | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    if (!proappsUserId) setSelectedOption(null);
  }, [proappsUserId]);
  useEffect(() => {
    if (source !== 'proapps') setSearch('');
  }, [source]);
  const query = useQuery({
    queryKey: userManagementKeys.proappsUsers(debounced),
    queryFn: () => fetchProappsUsers(debounced),
    enabled: source === 'proapps' && canRead && !readOnly,
  });
  const options = (query.data ?? []).map((user) => ({
    value: user.id,
    label: `${user.name} (${user.email})`,
  }));
  if (selectedOption && !options.some((item) => item.value === selectedOption.id)) {
    options.unshift({
      value: selectedOption.id,
      label: `${selectedOption.name} (${selectedOption.email})`,
    });
  }
  if (
    linkedUser?.externalUserId &&
    !options.some((item) => item.value === linkedUser.externalUserId)
  ) {
    options.unshift({
      value: linkedUser.externalUserId,
      label: `${linkedUser.name} (${linkedUser.email})`,
    });
  }

  return (
    <FormCard
      icon={IconUser}
      title={t('userForm.detailsTitle')}
      subtitle={t(readOnly ? 'userForm.detailsViewSubtitle' : 'userForm.detailsSubtitle')}
    >
      {readOnly ? (
        <Stack gap="md">
          <Badge variant="light" color={linkedUser?.proappsLinked ? 'teal' : 'gray'}>
            {t(linkedUser?.proappsLinked ? 'userForm.linkedStatus' : 'userForm.manualStatus')}
          </Badge>
          <ReadOnlyField label={t('userForm.name')} value={name} />
          <ReadOnlyField label={t('userForm.email')} value={email} />
        </Stack>
      ) : (
        <Stack gap="md">
          <SegmentedControl
            fullWidth
            value={source}
            onChange={(value) => onSourceChange(value as UserSource)}
            data={[
              { value: 'proapps', label: t('userForm.sourceProapps'), disabled: !canRead },
              { value: 'manual', label: t('userForm.sourceManual') },
            ]}
          />
          {source === 'proapps' ? (
            <>
              <Select
                label={t('userForm.proappsUser')}
                placeholder={t('userForm.proappsPlaceholder')}
                searchable
                clearable
                withAsterisk
                value={proappsUserId || null}
                onSearchChange={setSearch}
                onChange={(value) => {
                  setSelectedOption(query.data?.find((item) => item.id === value) ?? null);
                  onProappsUserChange(value ?? '');
                }}
                data={options}
                error={errors.proapps}
                disabled={!canRead}
                nothingFoundMessage={
                  query.isLoading ? t('userForm.proappsLoading') : t('userForm.proappsEmpty')
                }
              />
              {query.isError && (
                <Alert color="red">
                  {userApiMessage(query.error) || t('userForm.proappsLoadFailed')}
                </Alert>
              )}
            </>
          ) : (
            <>
              <TextInput
                label={t('userForm.name')}
                placeholder={t('userForm.namePlaceholder')}
                withAsterisk
                value={name}
                onChange={(event) => onNameChange(event.currentTarget.value)}
                error={errors.name}
              />
              <TextInput
                label={t('userForm.email')}
                placeholder={t('userForm.emailPlaceholder')}
                type="email"
                withAsterisk
                value={email}
                onChange={(event) => onEmailChange(event.currentTarget.value)}
                error={errors.email}
              />
            </>
          )}
        </Stack>
      )}
    </FormCard>
  );
}
