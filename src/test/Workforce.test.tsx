import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import Workforce from '../features/admin/Workforce';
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

vi.mock('../features/admin/EmployeeDetail', () => ({
  default: ({ employee, onBack }: any) => (
    <div>
      <p>Employee Detail: {employee.name}</p>
      <button onClick={onBack}>Back</button>
    </div>
  ),
}));

const mockAlert = vi.fn().mockResolvedValue(undefined);
const mockConfirm = vi.fn().mockResolvedValue(true);
vi.mock('../components/PopupProvider', () => ({
  usePopup: () => ({ alert: mockAlert, confirm: mockConfirm, prompt: vi.fn() }),
}));

const { mockCreateEmployee, mockUpdateEmployee, mockDeleteEmployee } = vi.hoisted(() => ({
  mockCreateEmployee: vi.fn(),
  mockUpdateEmployee: vi.fn(),
  mockDeleteEmployee: vi.fn(),
}));

vi.mock('../api/client', () => ({
  useEmployees: vi.fn(() => ({ data: [] })),
  useCreateEmployee: vi.fn(() => ({ mutate: mockCreateEmployee, mutateAsync: mockCreateEmployee, isPending: false })),
  useDeleteAdminEmployee: vi.fn(() => ({ mutate: mockDeleteEmployee, mutateAsync: mockDeleteEmployee })),
  useUpdateAdminEmployee: vi.fn(() => ({ mutate: mockUpdateEmployee, mutateAsync: mockUpdateEmployee, isPending: false })),
  useDepartments: vi.fn(() => ({ data: [] })),
  useRoles: vi.fn(() => ({ data: [] })),
}));

const employee = (overrides: any = {}) => ({
  id: 'EMP-1', name: 'Grace', lastName: 'Hopper', email: 'grace@example.com', role: 'Software Engineer', department: 'Engineering',
  status: 'active', hireDate: '2024-01-15', managerName: 'Ada Lovelace', location: 'Lagos Hub', avatar: null, salary: 150000,
  ...overrides,
});

describe('Workforce (admin)', () => {
  beforeEach(() => {
    mockAlert.mockClear();
    mockConfirm.mockClear();
    mockConfirm.mockResolvedValue(true);
    mockCreateEmployee.mockClear();
    mockUpdateEmployee.mockClear();
    mockDeleteEmployee.mockClear();
    vi.mocked(client.useEmployees).mockReturnValue({ data: [] } as any);
    vi.mocked(client.useDepartments).mockReturnValue({ data: [{ id: 'D-1', name: 'Engineering' }, { id: 'D-2', name: 'Sales' }] } as any);
    vi.mocked(client.useRoles).mockReturnValue({ data: [] } as any);
  });

  it('filters the employee list by name or id, case-insensitively', () => {
    vi.mocked(client.useEmployees).mockReturnValue({
      data: [employee(), employee({ id: 'EMP-2', name: 'Bob', lastName: 'Marley' })],
    } as any);
    render(<Workforce />);

    fireEvent.change(screen.getByPlaceholderText(/Search by name, ID/), { target: { value: 'grace' } });
    expect(screen.getByText('Grace Hopper')).toBeInTheDocument();
    expect(screen.queryByText('Bob Marley')).not.toBeInTheDocument();
  });

  it('opens a profile when the row is clicked, without selecting it for bulk actions', () => {
    vi.mocked(client.useEmployees).mockReturnValue({ data: [employee()], isLoading: false } as any);
    render(<Workforce />);

    fireEvent.click(screen.getByText('Grace Hopper').closest('tr')!);
    expect(screen.getByText('Employee Detail: Grace')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Back'));
    expect(screen.queryByText('1 selected')).not.toBeInTheDocument();
  });

  it('invites the first hire when there are no employees', () => {
    render(<Workforce />);
    expect(screen.getByText(/No employees yet/)).toBeInTheDocument();
  });

  describe('Selection and bulk actions', () => {
    it('selects an employee with the checkbox and shows the bulk actions', () => {
      vi.mocked(client.useEmployees).mockReturnValue({ data: [employee()], isLoading: false } as any);
      render(<Workforce />);

      fireEvent.click(screen.getByLabelText('Select Grace Hopper'));
      expect(screen.getByText('1 selected')).toBeInTheDocument();
    });

    it('deletes the selected employees after confirmation via the bulk bar', async () => {
      vi.mocked(client.useEmployees).mockReturnValue({
        data: [employee(), employee({ id: 'EMP-2', name: 'Bob', lastName: 'Marley' })],
      } as any);
      mockDeleteEmployee.mockResolvedValue(undefined);
      render(<Workforce />);

      fireEvent.click(screen.getByLabelText('Select Grace Hopper'));
      fireEvent.click(screen.getByLabelText('Select Bob Marley'));
      fireEvent.click(screen.getByText('Delete'));

      await vi.waitFor(() => expect(mockConfirm).toHaveBeenCalledWith('Are you sure you want to delete 2 employees?'));
      await vi.waitFor(() => expect(mockDeleteEmployee).toHaveBeenCalledTimes(2));
    });
  });

  describe('Row actions', () => {
    const openRoster = () => {
      render(<Workforce />);
    };

    it('opens the employee profile detail view', () => {
      vi.mocked(client.useEmployees).mockReturnValue({ data: [employee()], isLoading: false } as any);
      openRoster();

      fireEvent.click(screen.getByRole('button', { name: 'Grace Hopper' }));
      expect(screen.getByText('Employee Detail: Grace')).toBeInTheDocument();

      fireEvent.click(screen.getByText('Back'));
      expect(screen.getByText('Employees')).toBeInTheDocument();
    });

    it('asks for confirmation before deleting a single employee, skipping when declined', async () => {
      vi.mocked(client.useEmployees).mockReturnValue({ data: [employee()], isLoading: false } as any);
      mockConfirm.mockResolvedValueOnce(false);
      openRoster();

      fireEvent.click(screen.getByLabelText('Delete Grace Hopper'));
      await vi.waitFor(() => expect(mockConfirm).toHaveBeenCalled());
      expect(mockDeleteEmployee).not.toHaveBeenCalled();
    });

    it('deletes the employee once confirmed', async () => {
      vi.mocked(client.useEmployees).mockReturnValue({ data: [employee()], isLoading: false } as any);
      openRoster();

      fireEvent.click(screen.getByLabelText('Delete Grace Hopper'));
      await vi.waitFor(() => expect(mockDeleteEmployee).toHaveBeenCalledWith('EMP-1'));
    });

    it('opens the hiring wizard pre-filled for editing an existing employee', () => {
      vi.mocked(client.useEmployees).mockReturnValue({ data: [employee()], isLoading: false } as any);
      openRoster();

      fireEvent.click(screen.getByLabelText('Edit Grace Hopper'));
      expect(screen.getByDisplayValue('Grace')).toBeInTheDocument();
      expect(screen.getByText('Onboard New Talent')).toBeInTheDocument();
    });
  });

  describe('Filters sidebar', () => {
    it('filters by department and can be reset', () => {
      vi.mocked(client.useEmployees).mockReturnValue({
        data: [employee(), employee({ id: 'EMP-2', name: 'Bob', lastName: 'Marley', department: 'Sales' })],
      } as any);
      render(<Workforce />);
      fireEvent.click(screen.getByText('Filters'));

      fireEvent.click(screen.getByRole('button', { name: 'Sales' }));
      fireEvent.click(screen.getByText('Apply Filters'));

      expect(screen.queryByText('Grace Hopper')).not.toBeInTheDocument();
      expect(screen.getByText('Bob Marley')).toBeInTheDocument();

      fireEvent.click(screen.getByText('Filters'));
      fireEvent.click(screen.getByText('Reset All'));
      fireEvent.click(screen.getByText('Apply Filters'));

      expect(screen.getByText('Grace Hopper')).toBeInTheDocument();
      expect(screen.getByText('Bob Marley')).toBeInTheDocument();
    });
  });

  describe('Onboarding wizard', () => {
    const openWizard = () => {
      render(<Workforce />);
      fireEvent.click(screen.getByText('Add employee'));
    };

    it('blocks advancing past step 1 without name and email', () => {
      openWizard();
      fireEvent.click(screen.getByText('Next: Continue'));

      expect(mockAlert).toHaveBeenCalledWith('Please provide Name and Email to continue.');
      expect(screen.getByText('First Name is required')).toBeInTheDocument();
    });

    it('blocks advancing past step 2 without a job title', () => {
      openWizard();
      fireEvent.change(screen.getByPlaceholderText('John'), { target: { value: 'Grace' } });
      fireEvent.change(screen.getByPlaceholderText('john.doe@gmail.com'), { target: { value: 'grace@example.com' } });
      fireEvent.click(screen.getByText('Next: Continue'));

      fireEvent.change(screen.getByPlaceholderText('e.g. Senior Backend Dev'), { target: { value: '' } });
      fireEvent.click(screen.getByText('Next: Continue'));

      expect(mockAlert).toHaveBeenCalledWith('Please provide Role and Department to continue.');
    });

    it('walks through all 4 steps and creates the employee on confirmation', () => {
      mockCreateEmployee.mockImplementation((_payload, { onSuccess }) => onSuccess({}));
      openWizard();

      // Step 1
      fireEvent.change(screen.getByPlaceholderText('John'), { target: { value: 'Grace' } });
      fireEvent.change(screen.getByPlaceholderText('john.doe@gmail.com'), { target: { value: 'grace@example.com' } });
      fireEvent.click(screen.getByText('Next: Continue'));

      // Step 2 (role/department already have sensible defaults)
      fireEvent.change(screen.getByText('Select department...').closest('select')!, { target: { value: 'D-1' } });
      fireEvent.click(screen.getByText('Next: Continue'));

      // Step 3 (salary defaults to 120000)
      fireEvent.click(screen.getByText('Next: Finalize'));

      // Step 4: review & confirm
      expect(screen.getByText('Final Review & Sign-off')).toBeInTheDocument();
      fireEvent.click(screen.getByText('Confirm & Create Employee'));

      expect(mockCreateEmployee).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Grace', email: 'grace@example.com', status: 'onboarding' }),
        expect.objectContaining({ onSuccess: expect.any(Function), onError: expect.any(Function) })
      );
      expect(screen.queryByText('Onboard New Talent')).not.toBeInTheDocument();
    });

    it('shows the temporary password modal after creating a brand-new employee', () => {
      mockCreateEmployee.mockImplementation((_payload, { onSuccess }) => onSuccess({ temporaryPassword: 'Xy9!aBcD' }));
      openWizard();
      fireEvent.change(screen.getByPlaceholderText('John'), { target: { value: 'Grace' } });
      fireEvent.change(screen.getByPlaceholderText('john.doe@gmail.com'), { target: { value: 'grace@example.com' } });
      fireEvent.click(screen.getByText('Next: Continue'));
      fireEvent.change(screen.getByText('Select department...').closest('select')!, { target: { value: 'D-1' } });
      fireEvent.click(screen.getByText('Next: Continue'));
      fireEvent.click(screen.getByText('Next: Finalize'));
      fireEvent.click(screen.getByText('Confirm & Create Employee'));

      expect(screen.getByText('Employee Created!')).toBeInTheDocument();
      expect(screen.getByText('Xy9!aBcD')).toBeInTheDocument();
    });

    it('surfaces a create failure via popup instead of throwing', () => {
      mockCreateEmployee.mockImplementation((_payload, { onError }) => onError({ message: 'Email already in use' }));
      openWizard();
      fireEvent.change(screen.getByPlaceholderText('John'), { target: { value: 'Grace' } });
      fireEvent.change(screen.getByPlaceholderText('john.doe@gmail.com'), { target: { value: 'grace@example.com' } });
      fireEvent.click(screen.getByText('Next: Continue'));
      fireEvent.change(screen.getByText('Select department...').closest('select')!, { target: { value: 'D-1' } });
      fireEvent.click(screen.getByText('Next: Continue'));
      fireEvent.click(screen.getByText('Next: Finalize'));
      fireEvent.click(screen.getByText('Confirm & Create Employee'));

      expect(mockAlert).toHaveBeenCalledWith('Email already in use');
    });

    it('requires name, last name, and email before saving a draft', () => {
      openWizard();
      fireEvent.click(screen.getByText('Save Draft'));

      expect(mockAlert).toHaveBeenCalledWith('Please fill in Name, Last Name, and Email to save a draft.');
      expect(mockCreateEmployee).not.toHaveBeenCalled();
    });

    it('saves a draft with status "draft" once required fields are present', () => {
      mockCreateEmployee.mockImplementation((_payload, { onSuccess }) => onSuccess({}));
      openWizard();
      fireEvent.change(screen.getByPlaceholderText('John'), { target: { value: 'Grace' } });
      fireEvent.change(screen.getByPlaceholderText('Doe'), { target: { value: 'Hopper' } });
      fireEvent.change(screen.getByPlaceholderText('john.doe@gmail.com'), { target: { value: 'grace@example.com' } });
      fireEvent.click(screen.getByText('Save Draft'));

      expect(mockCreateEmployee).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'draft' }),
        expect.objectContaining({ onSuccess: expect.any(Function) })
      );
      expect(mockAlert).toHaveBeenCalledWith('Draft saved successfully.');
    });

    it('updates the existing employee (not create) when editing', () => {
      mockUpdateEmployee.mockImplementation((_payload, { onSuccess }) => onSuccess({}));
      vi.mocked(client.useEmployees).mockReturnValue({ data: [employee()], isLoading: false } as any);
      render(<Workforce />);
      fireEvent.click(screen.getByLabelText('Edit Grace Hopper'));

      fireEvent.click(screen.getByText('Next: Continue'));
      fireEvent.click(screen.getByText('Next: Continue'));
      fireEvent.click(screen.getByText('Next: Finalize'));
      fireEvent.click(screen.getByText('Confirm & Update Employee'));

      expect(mockUpdateEmployee).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'EMP-1', data: expect.objectContaining({ status: 'onboarding' }) }),
        expect.objectContaining({ onSuccess: expect.any(Function) })
      );
      expect(mockCreateEmployee).not.toHaveBeenCalled();
    });
  });
});
