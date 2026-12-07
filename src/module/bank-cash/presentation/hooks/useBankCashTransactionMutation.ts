import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { useTranslation } from '@/i18n';
import {
  createdJournalId,
  withCreatedTransferJournal,
} from '@/module/bank-cash/domain/accountPrefill';
import type { BankCashTransactionPayload } from '@/module/bank-cash/domain/transactionTypes';
import { submitBankCashTransaction } from '@/module/bank-cash/infrastructure/bankCashTransactionApi';
import { useReturnPath } from './useReturnPath';

export const useBankCashTransactionMutation = (successMessage?: string) => {
  const { t: tb } = useTranslation('bankCash');
  const navigate = useNavigate();
  const returnPath = useReturnPath();
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, BankCashTransactionPayload>({
    mutationFn: submitBankCashTransaction,
    onSuccess: async (result, variables) => {
      // Wait for the fresh balances, so the list never flashes the old ones after saving.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['accounts'] }),
        queryClient.invalidateQueries({ queryKey: ['journal_transactions'] }),
        queryClient.invalidateQueries({ queryKey: ['detail_account'] }),
      ]);

      notifications.show({
        color: 'teal',
        autoClose: 4000,
        title: tb('mutation.successTitle'),
        message: successMessage || tb('mutation.successMessage'),
      });

      navigate(
        variables.transactionType === 'TRANSFER_MONEY'
          ? withCreatedTransferJournal(returnPath, createdJournalId(result))
          : returnPath
      );
    },
    onError: (error) => {
      notifications.show({
        color: 'red',
        autoClose: 5000,
        title: tb('mutation.errorTitle'),
        message: error.message || tb('mutation.errorMessage'),
      });
    },
  });
};
