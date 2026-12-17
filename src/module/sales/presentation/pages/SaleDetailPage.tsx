import { useState } from 'react';
import { Alert, Box, Button, Stack } from '@mantine/core';
import { IconArrowLeft, IconInfoCircle, IconReceipt2 } from '@tabler/icons-react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppShellLayout } from '@/components/AppShellLayout';
import { ModuleHeader } from '@/components/ModuleHeader/ModuleHeader';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import type { CreateSalePaymentPayload } from '../../domain/sale';
import { hasIssuedReturn } from '../../domain/saleLocks';
import { PaySaleModal } from '../components/PaySaleModal';
import { SaleActionBar } from '../components/detail/SaleActionBar';
import { SaleDetailError, SaleDetailLoading } from '../components/detail/SaleDetailStates';
import { SaleDetailTabs } from '../components/detail/SaleDetailTabs';
import { SaleOverviewCard } from '../components/detail/SaleOverviewCard';
import { useSaleDisplay } from '../hooks/useSaleDisplay';
import { useCreateSalePayment } from '../hooks/useSaleMutations';
import { useSaleDetail, useSalePaymentsOfSale } from '../hooks/useSaleQueries';

export function SaleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const display = useSaleDisplay();
  const { t } = display;
  const { t: ts } = useTranslation('sales');
  const [payOpened, setPayOpened] = useState(false);
  const { data: sale, isLoading, isError, refetch } = useSaleDetail(id);
  const payMutation = useCreateSalePayment();
  // The same query as the history tab, so the tab can show its count before it is opened.
  const paymentsQuery = useSalePaymentsOfSale(id);

  const goBack = () => navigate(routes.sales.main);

  const handlePaySubmit = (payload: CreateSalePaymentPayload) => payMutation.mutateAsync(payload);

  if (isLoading) return <SaleDetailLoading />;
  if (isError || !sale) {
    return <SaleDetailError display={display} onBack={goBack} onRetry={() => refetch()} />;
  }

  const { code } = sale.displayStatus;
  let note: string | null = null;
  if (code === 'DRAFT') note = 'view.draftNote';
  else if (code === 'VOID') note = 'view.voidNote';
  else if (hasIssuedReturn(sale)) note = 'view.returnedNote';

  return (
    <AppShellLayout>
      <Box p={{ base: 'md', sm: 'xl' }}>
        <Stack gap="lg">
          <ModuleHeader
            icon={IconReceipt2}
            title={t('title')}
            description={t('description')}
            breadcrumbs={[
              { label: t('sales'), to: routes.sales.main },
              { label: sale.transactionNumber },
            ]}
            actions={
              <Button variant="default" leftSection={<IconArrowLeft size={16} />} onClick={goBack}>
                {t('back')}
              </Button>
            }
          />
          {note && (
            <Alert color="gray" variant="light" radius="md" icon={<IconInfoCircle size={18} />}>
              {ts(note)}
            </Alert>
          )}
          <SaleOverviewCard
            sale={sale}
            display={display}
            actions={<SaleActionBar sale={sale} onPay={() => setPayOpened(true)} />}
          />
          <SaleDetailTabs
            sale={sale}
            display={display}
            paymentCount={
              paymentsQuery.data
                ? paymentsQuery.data.pagination.total + (sale.creditApplications?.length ?? 0)
                : undefined
            }
          />
        </Stack>
      </Box>
      <PaySaleModal
        opened={payOpened}
        sale={sale}
        isSubmitting={payMutation.isPending}
        onClose={() => setPayOpened(false)}
        onSubmit={handlePaySubmit}
      />
    </AppShellLayout>
  );
}

export default SaleDetailPage;
