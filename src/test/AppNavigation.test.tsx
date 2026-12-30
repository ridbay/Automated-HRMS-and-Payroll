import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from '../App';

// Stands in for the real page: like it, reads initialTab only when it mounts.
vi.mock('../features/payroll/Payroll', () => ({
  default: ({ initialTab = 'dashboard' }: { initialTab?: string }) => {
    const [tab, setTab] = React.useState(initialTab);
    return (
      <div>
        <p data-testid="payroll-tab">{tab}</p>
        <button onClick={() => setTab('loans')}>in-page loans</button>
      </div>
    );
  },
}));
vi.mock('../layouts/Header', () => ({ default: () => null }));

const sidebar = (name: string) => screen.getAllByRole('button', { name }).at(0)!;

describe('Moving between pages that share a component', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('{}', { status: 404 }))));
    window.history.pushState({}, '', '/compliance');
    localStorage.setItem('zenhr_token', 't');
    localStorage.setItem('zenhr_user', JSON.stringify({ id: 'e1', name: 'Folake', email: 'f@x.test', role: 'HR_ADMIN', status: 'active' }));
  });

  it('switches Payroll and Compliance both ways, and reopens the page already showing', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <BrowserRouter><App /></BrowserRouter>
      </QueryClientProvider>,
    );
    expect(await screen.findByTestId('payroll-tab')).toHaveTextContent('compliance');

    fireEvent.click(sidebar('Payroll'));
    expect(await screen.findByTestId('payroll-tab')).toHaveTextContent('dashboard');

    fireEvent.click(sidebar('Compliance'));
    expect(await screen.findByTestId('payroll-tab')).toHaveTextContent('compliance');

    fireEvent.click(screen.getByText('in-page loans'));
    fireEvent.click(sidebar('Compliance'));
    expect(await screen.findByTestId('payroll-tab')).toHaveTextContent('compliance');
  });
});
