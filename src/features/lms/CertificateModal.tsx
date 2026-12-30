import React from 'react';
import { X, Award, Printer } from 'lucide-react';
import { useBranding } from '../../context/BrandingContext';
import { formatDate } from '../../utils/formatDate';

interface CertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  certificate: {
    recipientName: string;
    courseTitle: string;
    completedAt?: string | null;
    duration?: number | string;
    /** The enrolment's own ID, so the number is the same each time and can be looked up. */
    certificateId: string;
  } | null;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({ isOpen, onClose, certificate }) => {
  const { companyName } = useBranding();
  if (!isOpen || !certificate) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4">
      <div className="relative my-8 w-full max-w-3xl">
        <div className="mb-3 flex justify-end gap-2 print:hidden">
          <button onClick={handlePrint} className="btn btn-secondary">
            <Printer size={16} /> Print / Save PDF
          </button>
          <button onClick={onClose} aria-label="Close" className="btn btn-secondary btn-icon">
            <X size={16} />
          </button>
        </div>

        <div id="zenhr-certificate" className="rounded-xl bg-white p-12 text-center shadow-xl">
          <Award size={24} className="mx-auto text-indigo-600" />
          <h1 className="mt-4 font-serif text-3xl font-semibold text-slate-900">Certificate of Completion</h1>
          <p className="mt-8 text-sm text-slate-500">This is proudly presented to</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{certificate.recipientName}</p>
          <p className="mt-6 text-sm text-slate-500">for completing</p>
          <h2 className="mt-2 text-xl font-semibold text-slate-900">{certificate.courseTitle}</h2>
          {certificate.duration && (
            <p className="mt-1 text-sm text-slate-500">{certificate.duration} minutes of training</p>
          )}

          <div className="mt-12 grid grid-cols-3 items-end gap-4 border-t border-slate-200 pt-6 text-left text-sm">
            <div>
              <p className="font-medium text-slate-900">{companyName}</p>
              <p className="mt-1 text-xs text-slate-500">Issued by</p>
            </div>
            <div className="text-center">
              <p className="font-mono text-xs text-slate-900">{certificate.certificateId}</p>
              <p className="mt-1 text-xs text-slate-500">Certificate number</p>
            </div>
            <div className="text-right">
              <p className="font-medium text-slate-900">{formatDate(certificate.completedAt)}</p>
              <p className="mt-1 text-xs text-slate-500">Date completed</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
