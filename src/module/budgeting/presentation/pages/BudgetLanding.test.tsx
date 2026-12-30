import userEvent from '@testing-library/user-event';
import { render, screen } from '@test-utils';
import { vi } from 'vitest';
import { BudgetLanding } from './BudgetLanding';

vi.mock('./BudgetNeedActionsDialog', () => ({
  BudgetNeedActionsDialog: () => null,
}));

const renderLanding = (year: number, setYear = vi.fn()) => {
  render(
    <BudgetLanding
      year={year}
      setYear={setYear}
      canCreate={false}
      onCreate={vi.fn()}
      showEmpty={false}
      showApprovedActions={false}
      canRevise={false}
      onRevise={vi.fn()}
      onExport={vi.fn()}
    />
  );
  return setYear;
};

describe('<BudgetLanding /> year selector', () => {
  it('offers only the current and next year as selectable options', async () => {
    const currentYear = new Date().getFullYear();
    const setYear = renderLanding(currentYear);

    await userEvent.click(screen.getByRole('textbox', { name: 'Tahun anggaran' }));

    const options = screen.getAllByRole('option', { hidden: true });
    expect(options).toHaveLength(2);
    expect(options[0]).toHaveAttribute('value', String(currentYear));
    await userEvent.click(options[1]);
    expect(setYear).toHaveBeenCalledWith(currentYear + 1);
  });

  it('keeps a historical deep link visible without allowing it to be selected', async () => {
    const historicalYear = new Date().getFullYear() - 1;
    renderLanding(historicalYear);

    await userEvent.click(screen.getByRole('textbox', { name: 'Tahun anggaran' }));

    expect(screen.getAllByRole('option', { hidden: true })[2]).toHaveAttribute(
      'data-combobox-disabled',
      'true'
    );
  });
});
