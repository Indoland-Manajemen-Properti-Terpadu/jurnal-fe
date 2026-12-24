import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toApiError } from '@/lib/http/apiError';
import {
  commitSettingsImport,
  downloadSettingsImportTemplate,
  previewSettingsImport,
  type SettingsImportKind,
} from '@/module/settings/infrastructure/settingsImportApi';
import { fetchMenuRights } from '@/module/settings/infrastructure/myRightsApi';
import { settingKeys } from './settingKeys';

export function settingsImportError(error: unknown, fallback: string, language: string): string {
  const apiError = toApiError(error);
  return language === 'id'
    ? apiError.serverMessage || apiError.validationMessage || fallback
    : fallback;
}

export function useSettingsImport(kind: SettingsImportKind) {
  const queryClient = useQueryClient();
  const menuId = kind === 'taxes' ? 'JP-PRDCT' : 'JP-SETT';
  const rights = useQuery({
    queryKey: [...settingKeys.all, 'rights', menuId],
    queryFn: () => fetchMenuRights(menuId),
    staleTime: 60_000,
  });
  const download = useMutation({ mutationFn: () => downloadSettingsImportTemplate(kind) });
  const preview = useMutation({ mutationFn: (file: File) => previewSettingsImport(kind, file) });
  const commit = useMutation({
    mutationFn: ({ file, token }: { file: File; token: string }) =>
      commitSettingsImport(kind, file, token),
    onSuccess: () => {
      const key = {
        paymentTerms: settingKeys.paymentTerms(),
        paymentMethods: settingKeys.paymentMethods(),
        taxes: settingKeys.taxes(),
        numberFormats: settingKeys.numberFormats(),
      }[kind];
      queryClient.invalidateQueries({ queryKey: key });
      if (kind === 'numberFormats') {
        queryClient.invalidateQueries({ queryKey: settingKeys.numberFormatTypes() });
      }
    },
  });
  return { download, preview, commit, canCreate: rights.data?.create === true };
}
