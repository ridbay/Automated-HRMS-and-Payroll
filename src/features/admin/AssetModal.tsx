import React, { useState } from 'react';
import { useCreateAsset } from '../../api/asset.client';
import { X } from 'lucide-react';

interface AssetModalProps {
  isOpen: boolean;
  onClose: () => void;
  employees: any[];
}

export const AssetModal: React.FC<AssetModalProps> = ({ isOpen, onClose, employees }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Laptop');
  const [status, setStatus] = useState('Available');
  const [condition, setCondition] = useState('New');
  const [employeeId, setEmployeeId] = useState('');
  const [value, setValue] = useState('');

  const createAsset = useCreateAsset();

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createAsset.mutate(
      {
        name,
        category,
        status,
        condition,
        employeeId: employeeId || undefined,
        value: value ? parseInt(value) : 0,
      },
      {
        onSuccess: () => {
          onClose();
        },
      }
    );
  };

  return (
    <div className="fixed inset-0 scrim z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl relative">
        <button aria-label="Close"
          onClick={onClose}
          className="absolute right-6 top-6 text-slate-500 hover:text-slate-600"
        >
          <X size={20} />
        </button>
        <h2 className="text-xl font-semibold text-slate-900 mb-6">Add New Asset</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label block mb-1">Asset Name</label>
            <input
              required
              className="field"
              placeholder="e.g. MacBook Pro M3"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label block mb-1">Category</label>
              <select
                className="field"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Laptop">Laptop</option>
                <option value="Monitor">Monitor</option>
                <option value="Phone">Phone</option>
                <option value="Vehicle">Vehicle</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="label block mb-1">Status</label>
              <select
                className="field"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="Available">Available</option>
                <option value="Assigned">Assigned</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label block mb-1">Assign to Employee (Optional)</label>
            <select
              className="field"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
            >
              <option value="">-- Unassigned --</option>
              {employees.map((emp: any) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} {emp.lastName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label block mb-1">Value (₦)</label>
            <input
              type="number"
              className="field"
              placeholder="e.g. 1500000"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={createAsset.isPending}
            className="btn btn-primary w-full mt-4"
          >
            {createAsset.isPending ? 'Saving...' : 'Save Asset'}
          </button>
        </form>
      </div>
    </div>
  );
};
