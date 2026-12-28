import { fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useListState } from './useListState';

const List = () => {
  const state = useListState();
  const location = useLocation();
  return (
    <>
      <output data-testid="period">{state.period}</output>
      <output data-testid="url">{location.search}</output>
      <button type="button" onClick={() => state.setPeriod('last_year')}>
        Last year
      </button>
      <button type="button" onClick={() => state.setDate('startDate', '2025-07-01')}>
        Custom start
      </button>
      <Link to="/detail">Open detail</Link>
    </>
  );
};

const Detail = () => {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(-1)}>
      Back
    </button>
  );
};

describe('purchase list URL state', () => {
  it('restores the selected period after visiting a detail page', () => {
    render(
      <MemoryRouter initialEntries={['/list']}>
        <Routes>
          <Route path="/list" element={<List />} />
          <Route path="/detail" element={<Detail />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('Last year'));
    expect(screen.getByTestId('url')).toHaveTextContent('period=last_year');
    fireEvent.click(screen.getByText('Open detail'));
    fireEvent.click(screen.getByText('Back'));
    expect(screen.getByTestId('period')).toHaveTextContent('last_year');
  });

  it('switches to custom dates when editing a date', () => {
    render(
      <MemoryRouter initialEntries={['/list?period=this_year']}>
        <Routes>
          <Route path="/list" element={<List />} />
        </Routes>
      </MemoryRouter>
    );
    fireEvent.click(screen.getByText('Custom start'));
    expect(screen.getByTestId('period')).toHaveTextContent('custom');
    expect(screen.getByTestId('url')).toHaveTextContent('startDate=2025-07-01');
  });
});
