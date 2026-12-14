import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  downloadJournalImportTemplate,
  previewJournalImport,
  commitJournalImport,
} from '../../infrastructure/journalImportApi';

export const useJournalImport = () => {
  const queryClient = useQueryClient();
  const template = useMutation({ mutationFn: downloadJournalImportTemplate });
  const preview = useMutation({ mutationFn: previewJournalImport });
  const commit = useMutation({
    mutationFn: ({ file, token }: { file: File; token: string }) =>
      commitJournalImport(file, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journal_history'] });
      queryClient.invalidateQueries({ queryKey: ['transaction_by_account'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
  return { template, preview, commit };
};
