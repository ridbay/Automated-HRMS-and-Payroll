import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import HRDashboard from '../features/admin/HRDashboard';
import * as client from '../api/client';

vi.mock('framer-motion', () => {
  const stripMotionProps = ({
    initial, animate, exit, transition, whileHover, whileTap, layout, layoutId, variants, ...rest
  }: any) => rest;
  const componentCache = new Map<string, any>();
  const motion = new Proxy(
    {},
    {
      get: (_target, tag: string) => {
        if (!componentCache.has(tag)) {
          componentCache.set(tag, React.forwardRef((props: any, ref: any) => React.createElement(tag, { ...stripMotionProps(props), ref })));
        }
        return componentCache.get(tag);
      },
    }
  );
  return { motion, AnimatePresence: ({ children }: any) => React.createElement(React.Fragment, null, children) };
});

vi.mock('recharts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('recharts')>();
  return { ...actual, ResponsiveContainer: ({ children }: any) => React.createElement('div', null, children) };
});

const mockSetActiveTab = vi.fn();
vi.mock('../context/NavigationContext', () => ({
  useNavigation: () => ({ setActiveTab: mockSetActiveTab }),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'admin-1', name: 'Ada Lovelace', role: 'HR_ADMIN' } }),
}));

const { mockDownloadReportCsv } = vi.hoisted(() => ({ mockDownloadReportCsv: vi.fn() }));

vi.mock('../api/client', () => ({
  useDashboardStats: vi.fn(() => ({ data: undefined, isLoading: false })),
  downloadReportCsv: mockDownloadReportCsv,
}));

const dashboardData = (overrides: any = {}) => ({
  totalHeadcount: 50,
  newHires: 4,
  attritionRate: '5%',
  openPositions: 3,
  totalPayroll: 12_500_000,
  deptData: [{ name: 'Engineering', value: 20, fill: '#6366f1' }],
  diversityData: [{ name: 'Female', value: 25, fill: '#f43f5e' }],
  headcountTrend: [{ month: 'Jan', total: 45 }],
  alerts: [],
  recentActivity: [],
  events: { birthdays: [], anniversaries: [] },
  ...overrides,
});

describe('HRDashboard (admin)', () => {
  beforeEach(() => {
    mockSetActiveTab.mockClear();
    mockDownloadReportCsv.mockClear();
    mockDownloadReportCsv.mockResolvedValue(undefined);
    vi.mocked(client.useDashboardStats).mockReturnValue({ data: dashboardData(), isLoading: false } as any);
  });

  it('shows a loading skeleton while stats load', () => {
    vi.mocked(client.useDashboardStats).mockReturnValue({ data: undefined, isLoading: true } as any);
    const { container } = render(<HRDashboard />);
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });

  it('renders KPI values from the dashboard stats, formatting payroll in millions', () => {
    render(<HRDashboard />);
    expect(screen.getByRole('button', { name: /^Headcount/ })).toHaveTextContent('50');
    expect(screen.getByText('₦12.5M')).toBeInTheDocument();
  });

  it('says you are caught up when there are no alerts', () => {
    render(<HRDashboard />);
    expect(screen.getByText('You’re all caught up.')).toBeInTheDocument();
  });

  it('lists alerts, each opening the screen that resolves it', () => {
    vi.mocked(client.useDashboardStats).mockReturnValue({
      data: dashboardData({ alerts: [{ type: 'red', iconType: 'FileText', title: 'Missing tax docs', sub: '3 employees' }] }),
      isLoading: false,
    } as any);
    render(<HRDashboard />);
    expect(screen.getByText('Missing tax docs')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Missing tax docs'));
    expect(mockSetActiveTab).toHaveBeenCalled();
  });

  it('renders recent activity entries', () => {
    vi.mocked(client.useDashboardStats).mockReturnValue({
      data: dashboardData({ recentActivity: [{ ev: 'Grace Hopper was onboarded', t: '2h ago', color: 'bg-emerald-500' }] }),
      isLoading: false,
    } as any);
    render(<HRDashboard />);
    expect(screen.getByText('Grace Hopper was onboarded')).toBeInTheDocument();
  });

  it('shows fallback text when there are no birthdays or anniversaries this month', () => {
    render(<HRDashboard />);
    expect(screen.getByText('No birthdays')).toBeInTheDocument();
    expect(screen.getByText('No anniversaries')).toBeInTheDocument();
  });

  it('lists birthdays and anniversaries when present', () => {
    vi.mocked(client.useDashboardStats).mockReturnValue({
      data: dashboardData({ events: { birthdays: ['Grace Hopper', 'Ada Lovelace'], anniversaries: ['Bob Marley'] } }),
      isLoading: false,
    } as any);
    render(<HRDashboard />);
    expect(screen.getByText('Grace Hopper, Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText('Bob Marley')).toBeInTheDocument();
  });

  it('navigates when a figure is clicked', () => {
    render(<HRDashboard />);
    fireEvent.click(screen.getByRole('button', { name: /^Open positions/ }));
    expect(mockSetActiveTab).toHaveBeenCalledWith('recruitment');
  });

  it('goes to the employee list from Add employee', () => {
    render(<HRDashboard />);
    fireEvent.click(screen.getByText('Add employee'));
    expect(mockSetActiveTab).toHaveBeenCalledWith('workforce');
  });

  it('exports the employee report as CSV, showing progress state', async () => {
    let resolveExport: () => void;
    mockDownloadReportCsv.mockReturnValue(new Promise<void>((resolve) => { resolveExport = resolve; }));
    render(<HRDashboard />);

    fireEvent.click(screen.getByText('Export employees'));
    expect(screen.getByText('Exporting…')).toBeInTheDocument();
    expect(mockDownloadReportCsv).toHaveBeenCalledWith('employees');

    resolveExport!();
    await waitFor(() => expect(screen.getByText('Export employees')).toBeInTheDocument());
  });

  it('does not crash the export flow when the download rejects', async () => {
    mockDownloadReportCsv.mockRejectedValue(new Error('network error'));
    render(<HRDashboard />);
    fireEvent.click(screen.getByText('Export employees'));
    await waitFor(() => expect(screen.getByText('Export employees')).toBeInTheDocument());
  });
});
