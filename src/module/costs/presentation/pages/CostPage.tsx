import { useLocation, useParams } from 'react-router-dom';
import { AppShellLayout } from '@/components/AppShellLayout';
import ExpenseDetailPage from './ExpenseDetailPage';
import ExpenseFormPage from './ExpenseFormPage';
import ExpenseListPage from './ExpenseListPage';

function CostPage() {
  const location = useLocation();
  const { id } = useParams();

  const page =
    location.pathname.endsWith('/new') || location.pathname.endsWith('/edit') ? (
      <ExpenseFormPage />
    ) : id ? (
      <ExpenseDetailPage />
    ) : (
      <ExpenseListPage />
    );

  return <AppShellLayout>{page}</AppShellLayout>;
}

export default CostPage;
