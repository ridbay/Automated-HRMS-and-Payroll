import React from 'react';
import { X, Award, Printer } from 'lucide-react';

interface CertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  certificate: {
    recipientName: string;
    courseTitle: string;
    completedAt?: string | null;
    duration?: number | string;
    certificateId?: string;
    issuerName?: string;
  } | null;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({ isOpen, onClose, certificate }) => {
  if (!isOpen || !certificate) return null;

  const dateFormatted = certificate.completedAt
    ? new Date(certificate.completedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

  const certId =
    certificate.certificateId ||
    `ZHR-${(certificate.courseTitle || 'CRS').substring(0, 3).toUpperCase()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;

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
              <p className="font-medium text-slate-900">{certificate.issuerName || 'Sarah Jenkins, VP of People'}</p>
              <p className="mt-1 text-xs text-slate-500">Issued by</p>
            </div>
            <div className="text-center">
              <p className="font-mono text-xs text-slate-900">{certId}</p>
              <p className="mt-1 text-xs text-slate-500">Certificate number</p>
            </div>
            <div className="text-right">
              <p className="font-medium text-slate-900">{dateFormatted}</p>
              <p className="mt-1 text-xs text-slate-500">Date of issue</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
