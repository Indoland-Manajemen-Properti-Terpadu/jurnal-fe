import { render, screen } from '@test-utils';
import { DocumentJourney } from './DocumentJourney';

describe('DocumentJourney completion', () => {
  it('shows a paid badge only for the service-completed stage', () => {
    const step = {
      kind: 'completion' as const,
      state: 'done' as const,
      documents: [],
      current: false,
      stageLabel: 'Pembelian selesai',
    };
    const { rerender } = render(
      <DocumentJourney steps={[{ ...step, completed: false }]} flowDriven />
    );
    expect(screen.getByText('Pembelian selesai')).toBeInTheDocument();
    expect(screen.queryByText('Lunas')).not.toBeInTheDocument();

    rerender(<DocumentJourney steps={[{ ...step, completed: true }]} flowDriven />);
    expect(screen.getByText('Lunas')).toBeInTheDocument();

    rerender(<DocumentJourney steps={[{ ...step, state: 'todo', completed: true }]} flowDriven />);
    expect(screen.queryByText('Lunas')).not.toBeInTheDocument();
  });

  it('shows paid badges on completed advance and retention stages', () => {
    render(
      <DocumentJourney
        flowDriven
        steps={[
          {
            kind: 'advance',
            state: 'done',
            documents: [],
            current: false,
            stageLabel: 'Uang muka',
          },
          {
            kind: 'retention',
            state: 'done',
            documents: [],
            current: false,
            stageLabel: 'Pelepasan retensi',
          },
        ]}
      />
    );

    expect(screen.getAllByText('Lunas')).toHaveLength(2);
  });

  it('shows the maintenance note while completion is pending', () => {
    render(
      <DocumentJourney
        flowDriven
        steps={[
          {
            kind: 'completion',
            state: 'todo',
            documents: [],
            current: false,
            completed: false,
            note: 'Masa pemeliharaan',
          },
        ]}
      />
    );
    expect(screen.getByText('Masa pemeliharaan')).toBeInTheDocument();
    expect(screen.queryByText('Lunas')).not.toBeInTheDocument();
  });

  it('shows skipped stages as not applicable without a completion badge', () => {
    const { container } = render(
      <DocumentJourney
        flowDriven
        steps={[
          {
            kind: 'procurement',
            state: 'skipped',
            documents: [],
            current: false,
            stageLabel: 'Pengadaan',
          },
        ]}
      />
    );

    expect(screen.getByText('Tidak berlaku')).toBeInTheDocument();
    expect(screen.queryByText('Selesai')).not.toBeInTheDocument();
    expect(container.querySelector('[data-done="true"]')).not.toBeInTheDocument();
  });
});
