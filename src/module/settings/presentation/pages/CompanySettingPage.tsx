import { useRef, useState } from 'react';
import {
  Alert,
  Button,
  Checkbox,
  Box,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  TextInput,
  Textarea,
  VisuallyHidden,
} from '@mantine/core';
import { IconAddressBook, IconBuildingStore, IconInfoCircle, IconLock } from '@tabler/icons-react';
import { DetailCardHeader } from '@/components/DetailCardHeader/DetailCardHeader';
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

import classes from './CompanySettingPage.module.css';

const panel = { withBorder: true, radius: 'lg', bg: 'white' } as const;
const panelPadding = { base: 'md', sm: 'lg' } as const;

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

  const set = (key: keyof typeof COMPANY_LIMITS, value: string) => {
    if (form) setDraft({ ...form, [key]: value });
  };
  const fieldError = (key: keyof typeof COMPANY_LIMITS) => {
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

  const field = (key: keyof typeof COMPANY_LIMITS) => ({
    radius: 'md' as const,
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
        <div className={classes.container}>
          <div className={classes.layout}>
            <Stack gap="md">
              {!canEdit && (
                <Alert color="blue" variant="light" radius="md" icon={<IconLock size={18} />}>
                  {t('company.readOnly')}
                </Alert>
              )}
              <Paper {...panel} p={0}>
                <Box className={classes.sectionHeader} px={panelPadding} py="md">
                  <DetailCardHeader
                    icon={<IconBuildingStore size={18} stroke={1.8} />}
                    title={t('company.identity.title')}
                    subtitle={t('company.identity.subtitle')}
                    mb={0}
                  />
                </Box>
                <Box p={panelPadding}>
                  <Stack gap="lg">
                    <CompanyLogoField
                      logo={profile.logo}
                      name={form.name}
                      canEdit={canEdit}
                      uploading={uploadLogo.isPending}
                      removing={removeLogo.isPending}
                      onPick={(file) => uploadLogo.mutate(file)}
                      onRemove={() => removeLogo.mutate()}
                    />
                    <Stack gap="md">
                      <TextInput
                        withAsterisk
                        label={t('company.field.name')}
                        description={t('company.field.nameHelp')}
                        placeholder={t('company.field.namePlaceholder')}
                        autoComplete="organization"
                        {...field('name')}
                      />
                      <Checkbox
                        label={t('company.field.commercial')}
                        description={t('company.field.commercialHelp')}
                        checked={form.is_profit ?? true}
                        disabled={!canEdit || save.isPending}
                        onChange={(event) =>
                          setDraft({ ...form, is_profit: event.currentTarget.checked })
                        }
                      />
                      <div className={classes.fieldRow}>
                        <TextInput
                          label={t('company.field.npwp')}
                          placeholder={t('company.field.npwpPlaceholder')}
                          {...field('npwp')}
                        />
                        <TextInput
                          type="tel"
                          autoComplete="tel"
                          label={t('company.field.phone')}
                          placeholder={t('company.field.phonePlaceholder')}
                          {...field('phone')}
                        />
                      </div>
                      <Textarea
                        autosize
                        minRows={2}
                        autoComplete="street-address"
                        label={t('company.field.address')}
                        placeholder={t('company.field.addressPlaceholder')}
                        {...field('address')}
                      />
                      <div className={`${classes.fieldRow} ${classes.addressRow}`}>
                        <TextInput
                          autoComplete="address-level2"
                          label={t('company.field.city')}
                          placeholder={t('company.field.cityPlaceholder')}
                          {...field('city')}
                        />
                        <TextInput
                          autoComplete="postal-code"
                          label={t('company.field.postalCode')}
                          placeholder={t('company.field.postalCodePlaceholder')}
                          inputMode="numeric"
                          {...field('postalCode')}
                        />
                      </div>
                    </Stack>
                  </Stack>
                </Box>
              </Paper>
              <Paper {...panel} p={0}>
                <Box className={classes.sectionHeader} px={panelPadding} py="md">
                  <DetailCardHeader
                    icon={<IconAddressBook size={18} stroke={1.8} />}
                    title={t('company.contactsTitle')}
                    subtitle={t('company.field.notPrinted')}
                    mb={0}
                  />
                </Box>
                <Stack p={panelPadding} gap="md">
                  <div className={classes.fieldRow}>
                    <TextInput
                      type="email"
                      autoComplete="email"
                      label={t('company.field.email')}
                      placeholder={t('company.field.emailPlaceholder')}
                      {...field('email')}
                    />
                    <TextInput
                      autoComplete="url"
                      label={t('company.field.website')}
                      placeholder={t('company.field.websitePlaceholder')}
                      {...field('website')}
                    />
                  </div>
                </Stack>
              </Paper>
            </Stack>
            <Paper {...panel} className={classes.preview} p={0}>
              <CompanyLetterhead
                form={form}
                logoUrl={resolveLogoUrl(profile.logo?.filePath ?? null)}
              />
            </Paper>
          </div>
          <VisuallyHidden role="status">
            {canEdit && (changed ? t('company.actions.unsaved') : t('company.actions.upToDate'))}
          </VisuallyHidden>
          {canEdit && changed && (
            <Paper {...panel} className={classes.footer} px={panelPadding} py="sm">
              <Text size="sm" c="primary.8" aria-hidden="true">
                {t('company.actions.unsaved')}
              </Text>
              <Group gap="xs" className={classes.actions}>
                <Button type="button" variant="default" disabled={save.isPending} onClick={discard}>
                  {t('company.actions.discard')}
                </Button>
                <Button type="submit" loading={save.isPending}>
                  {t('company.actions.save')}
                </Button>
              </Group>
            </Paper>
          )}
        </div>
      </form>
    </SettingsLayout>
  );
}
