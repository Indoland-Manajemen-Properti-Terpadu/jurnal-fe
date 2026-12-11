import { useRef, useState } from 'react';
import {
  Alert,
  Button,
  Divider,
  Grid,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  TextInput,
  Textarea,
} from '@mantine/core';
import { IconInfoCircle, IconLock } from '@tabler/icons-react';
import { UnsavedChangesGuard } from '@/components/UnsavedChangesGuard/UnsavedChangesGuard';
import { useTranslation } from '@/i18n';
import {
  COMPANY_LIMITS,
  hasCompanyErrors,
  isCompanyFormChanged,
  toCompanyBody,
  toCompanyForm,
  validateCompanyForm,
  type CompanyForm,
} from '@/module/settings/domain/companyProfile';
import { resolveLogoUrl } from '@/module/settings/infrastructure/companyProfileApi';
import { CompanyLetterhead } from '@/module/settings/presentation/components/company/CompanyLetterhead';
import { CompanyLogoField } from '@/module/settings/presentation/components/company/CompanyLogoField';
import SettingsLayout from '@/module/settings/presentation/components/SettingsLayout';
import {
  useCompanyErrorMessage,
  useCompanyMutations,
  useCompanyProfile,
  useCompanyRights,
} from '@/module/settings/presentation/hooks/useCompanyProfile';

/** The company identity printed in the header of purchasing documents, edited beside a live preview of that header. */
export default function CompanySettingPage() {
  const { t } = useTranslation('settings');
  const query = useCompanyProfile();
  const describe = useCompanyErrorMessage();
  const canEdit = useCompanyRights().update;
  const { save, uploadLogo, removeLogo } = useCompanyMutations();
  const profile = query.data;

  // `draft` holds what is typed; until the person types, the page shows what is saved.
  const [draft, setDraft] = useState<CompanyForm | null>(null);
  const [attempted, setAttempted] = useState(false);
  const saved = profile ? toCompanyForm(profile) : null;
  const form = draft ?? saved;
  const changed = Boolean(draft && saved && isCompanyFormChanged(draft, saved));
  const changedRef = useRef(changed);
  changedRef.current = changed;

  const errors = form ? validateCompanyForm(form) : {};
  const blocked = hasCompanyErrors(errors);

  const set = (key: keyof CompanyForm, value: string) => {
    if (form) setDraft({ ...form, [key]: value });
  };
  const fieldError = (key: keyof CompanyForm) => {
    const found = attempted ? errors[key] : undefined;
    if (!found) return undefined;
    return t(`company.error.${found}`, { max: COMPANY_LIMITS[key] });
  };

  const submit = () => {
    if (!form || !changed) return;
    if (blocked) {
      setAttempted(true);
      return;
    }
    save.mutate(toCompanyBody(form), {
      onSuccess: () => {
        setDraft(null);
        setAttempted(false);
      },
    });
  };

  const discard = () => {
    setDraft(null);
    setAttempted(false);
  };

  const header = { title: t('company.title'), description: t('company.description') };

  if (query.isPending) {
    return (
      <SettingsLayout {...header}>
        <Stack gap="lg">
          <Skeleton height={260} radius="lg" />
          <Skeleton height={200} radius="lg" />
        </Stack>
      </SettingsLayout>
    );
  }

  if (query.isError || !profile || !form) {
    return (
      <SettingsLayout {...header}>
        <Alert
          color="red"
          variant="light"
          radius="md"
          icon={<IconInfoCircle size={18} />}
          title={t('company.loadError')}
        >
          <Stack gap="xs" align="flex-start">
            <Text size="sm">{describe(query.error)}</Text>
            <Button variant="default" size="xs" onClick={() => query.refetch()}>
              {t('company.retry')}
            </Button>
          </Stack>
        </Alert>
      </SettingsLayout>
    );
  }

  const field = (key: keyof CompanyForm) => ({
    value: form[key],
    maxLength: COMPANY_LIMITS[key],
    readOnly: !canEdit,
    error: fieldError(key),
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      set(key, event.currentTarget.value),
  });

  return (
    <SettingsLayout {...header}>
      <UnsavedChangesGuard
        when={() => changedRef.current}
        title={t('company.leave.title')}
        body={t('company.leave.body')}
        leaveLabel={t('company.leave.confirm')}
        stayLabel={t('company.leave.stay')}
      />
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Grid gutter="lg" align="flex-start">
          <Grid.Col span={{ base: 12, xl: 7 }}>
            <Stack gap="md">
              {!canEdit && (
                <Alert color="blue" variant="light" radius="md" icon={<IconLock size={18} />}>
                  {t('company.readOnly')}
                </Alert>
              )}

              <Paper withBorder radius="lg" p="lg" bg="white">
                <Stack gap="md" maw={720}>
                  <Text fw={600}>{t('company.printedTitle')}</Text>
                  <CompanyLogoField
                    logo={profile.logo}
                    name={form.name}
                    canEdit={canEdit}
                    uploading={uploadLogo.isPending}
                    removing={removeLogo.isPending}
                    onPick={(file) => uploadLogo.mutate(file)}
                    onRemove={() => removeLogo.mutate()}
                  />
                  <TextInput
                    radius="md"
                    withAsterisk
                    label={t('company.field.name')}
                    description={t('company.field.nameHelp')}
                    placeholder={t('company.field.namePlaceholder')}
                    {...field('name')}
                  />
                  <Group grow align="flex-start" wrap="wrap">
                    <TextInput
                      radius="md"
                      label={t('company.field.npwp')}
                      placeholder={t('company.field.npwpPlaceholder')}
                      {...field('npwp')}
                    />
                    <TextInput
                      radius="md"
                      label={t('company.field.phone')}
                      placeholder={t('company.field.phonePlaceholder')}
                      {...field('phone')}
                    />
                  </Group>
                  <Textarea
                    radius="md"
                    autosize
                    minRows={2}
                    label={t('company.field.address')}
                    placeholder={t('company.field.addressPlaceholder')}
                    {...field('address')}
                  />
                  <Group align="flex-start" wrap="wrap">
                    <TextInput
                      radius="md"
                      label={t('company.field.city')}
                      placeholder={t('company.field.cityPlaceholder')}
                      style={{ flex: '1 1 220px' }}
                      {...field('city')}
                    />
                    <TextInput
                      radius="md"
                      label={t('company.field.postalCode')}
                      placeholder={t('company.field.postalCodePlaceholder')}
                      inputMode="numeric"
                      w={{ base: '100%', sm: 140 }}
                      {...field('postalCode')}
                    />
                  </Group>
                  <Divider />
                  <Text fw={600}>{t('company.otherContactsTitle')}</Text>
                  <Group grow align="flex-start" wrap="wrap">
                    <TextInput
                      type="email"
                      label={t('company.field.email')}
                      placeholder={t('company.field.emailPlaceholder')}
                      {...field('email')}
                    />
                    <TextInput
                      label={t('company.field.website')}
                      placeholder={t('company.field.websitePlaceholder')}
                      {...field('website')}
                    />
                  </Group>
                </Stack>
              </Paper>
            </Stack>
          </Grid.Col>

          <Grid.Col span={{ base: 12, xl: 5 }}>
            <Stack gap="lg" pos={{ base: 'static', xl: 'sticky' }} top={20}>
              <Paper withBorder radius="lg" p="lg" bg="white">
                <CompanyLetterhead
                  form={form}
                  logoUrl={resolveLogoUrl(profile.logo?.filePath ?? null)}
                />
              </Paper>
            </Stack>
          </Grid.Col>
        </Grid>
        {canEdit && changed && (
          <Paper
            withBorder
            radius="md"
            p="sm"
            bg="white"
            pos="sticky"
            bottom={0}
            mt="md"
            style={{ zIndex: 'var(--jurnal-z-sticky)' }}
          >
            <Group justify="flex-end" gap="xs">
              <Button variant="default" disabled={save.isPending} onClick={discard}>
                {t('company.actions.discard')}
              </Button>
              <Button type="submit" loading={save.isPending}>
                {t('company.actions.save')}
              </Button>
            </Group>
          </Paper>
        )}
      </form>
    </SettingsLayout>
  );
}
