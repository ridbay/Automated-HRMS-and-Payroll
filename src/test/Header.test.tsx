import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Header from '../layouts/Header';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NavigationProvider } from '../context/NavigationContext';
import { AuthContext } from '../context/AuthContext';

const { mockMarkRead } = vi.hoisted(() => ({ mockMarkRead: vi.fn() }));
vi.mock('../api/notification.client', () => ({
  useNotifications: () => ({
    data: {
      unread: 1,
      items: [
        { id: 'NTF-1', type: 'leave', title: 'Leave request to review', message: 'Amaka Eze asked for Annual Leave.', targetTab: 'leave-approvals', readAt: null, createdAt: new Date().toISOString() },
        { id: 'NTF-2', type: 'payroll', title: 'Payslip ready', message: 'Your November payslip is available.', targetTab: 'my-payroll', readAt: '2026-12-01', createdAt: '2026-12-01T08:00:00Z' },
      ],
    },
  }),
  useMarkNotificationsRead: () => ({ mutate: mockMarkRead }),
}));

describe('Header Component', () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  const mockUser = {
    id: 'emp-1',
    name: 'Sarah Connor',
    email: 'sarah@zenhr.test',
    role: 'HR_ADMIN',
    companyId: 'comp-1',
    companyName: 'ZenHR Tech',
  };

  const mockLogout = vi.fn();

  const renderHeader = (user = mockUser) => {
    return render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/payroll']}>
          <AuthContext.Provider
            value={{
              user: user as any,
              token: 'test-token',
              isAuthenticated: !!user,
              login: vi.fn(),
              logout: mockLogout,
              updateUser: vi.fn(),
            }}
          >
            <NavigationProvider>
              <Header />
            </NavigationProvider>
          </AuthContext.Provider>
        </MemoryRouter>
      </QueryClientProvider>
    );
  };

  it('shows who is signed in, with their role in the menu, when logged in', () => {
    renderHeader();

    expect(screen.getByText('Sarah Connor')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Sarah Connor'));
    expect(screen.getByText('HR admin')).toBeInTheDocument();
  });

  it('toggles profile menu when clicking avatar', () => {
    renderHeader();

    const profileTrigger = screen.getByText('Sarah Connor').closest('button');
    expect(profileTrigger).toBeInTheDocument();

    fireEvent.click(profileTrigger!);
    expect(screen.getByText('Log out')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Log out'));
    expect(mockLogout).toHaveBeenCalled();
  });

  it('opens Command Palette when clicking search trigger', () => {
    renderHeader();

    const searchTrigger = screen.getByText('Search');
    expect(searchTrigger).toBeInTheDocument();

    fireEvent.click(searchTrigger);
    expect(screen.getByPlaceholderText(/Type a command or search/i)).toBeInTheDocument();
  });

  it('toggles Notification Center when clicking the bell icon', async () => {
    renderHeader();

    const bellButton = screen.getByTitle('Notifications');
    expect(bellButton).toBeInTheDocument();

    fireEvent.click(bellButton);
    expect(screen.getByText('Notifications')).toBeInTheDocument();
    expect(screen.getByText('Payslip ready')).toBeInTheDocument();
    expect(bellButton).toHaveAccessibleName('Notifications, 1 unread');

    fireEvent.click(screen.getByText('Mark all read'));
    expect(mockMarkRead).toHaveBeenLastCalledWith(undefined);

    fireEvent.click(screen.getByText('Leave request to review'));
    expect(mockMarkRead).toHaveBeenLastCalledWith('NTF-1');
    await waitFor(() => expect(screen.queryByText('Payslip ready')).not.toBeInTheDocument());
  });

  it('returns null when user is not authenticated', () => {
    const { container } = renderHeader(null as any);
    expect(container.firstChild).toBeNull();
  });

  it('renders topbar AI input space with friendly placeholder and allows typing', () => {
    renderHeader();

    const aiInput = screen.getByLabelText(/Ask ZenHR AI anything/i) as HTMLInputElement;
    expect(aiInput).toBeInTheDocument();
    expect(aiInput.placeholder).toMatch(/Ask (ZenHR )?AI/i);

    fireEvent.change(aiInput, { target: { value: 'How many leave days do I have?' } });
    expect(aiInput.value).toBe('How many leave days do I have?');
  });

  it('submits query from topbar AI input and opens AI assistant drawer', () => {
    renderHeader();

    const aiInput = screen.getByLabelText(/Ask ZenHR AI anything/i) as HTMLInputElement;
    fireEvent.change(aiInput, { target: { value: 'When is the next payday?' } });

    // Submit via form / Enter key
    fireEvent.submit(aiInput.closest('form')!);

    // AIAssistant should be open with the question
    expect(screen.getByText('When is the next payday?')).toBeInTheDocument();
    expect(screen.getByText('ZenHR Assistant')).toBeInTheDocument();
    expect(aiInput.value).toBe('');
  });

  it('opens AI assistant drawer when clicking the Sparkles button in topbar', () => {
    renderHeader();

    const openAiBtn = screen.getByTitle('ZenHR AI Assistant');
    expect(openAiBtn).toBeInTheDocument();

    fireEvent.click(openAiBtn);
    expect(screen.getByText('ZenHR Assistant')).toBeInTheDocument();
  });
});
