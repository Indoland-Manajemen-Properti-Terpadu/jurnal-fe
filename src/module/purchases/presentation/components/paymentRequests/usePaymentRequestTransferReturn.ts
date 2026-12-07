import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';

/** Read a transfer-returned journal and clear its one-time URL state. */
export const usePaymentRequestTransferReturn = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const returnedTransferId = searchParams.get('fundingTransferJournalId');
  const transferLinkFailed = searchParams.get('fundingTransferLinkFailed') === 'true';

  useEffect(() => {
    if (
      !returnedTransferId &&
      !transferLinkFailed &&
      searchParams.get('fundingTransferReturn') !== 'true'
    ) {
      return;
    }
    const next = new URLSearchParams(searchParams);
    next.delete('fundingTransferJournalId');
    next.delete('fundingTransferLinkFailed');
    next.delete('fundingTransferReturn');
    setSearchParams(next, { replace: true });
  }, [returnedTransferId, searchParams, setSearchParams, transferLinkFailed]);

  return { returnedTransferId, transferLinkFailed };
};
