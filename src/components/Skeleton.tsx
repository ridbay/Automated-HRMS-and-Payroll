
import React from 'react';

interface SkeletonProps {
  className?: string;
  variant?: 'rect' | 'circle' | 'text';
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '', variant = 'rect' }) => {
  const baseClass = "skeleton";
  const variants = {
    rect: "rounded-lg",
    circle: "rounded-full",
    text: "rounded-sm h-4"
  };

  return (
    <div className={`${baseClass} ${variants[variant]} ${className}`} />
  );
};

export const CardSkeleton: React.FC<{ height?: string, children?: React.ReactNode }> = ({ height = "h-48", children }) => (
  <div className={`card p-6 ${height} flex flex-col gap-4 overflow-hidden`}>
    {children || (
      <>
        <Skeleton className="w-1/3 h-6" />
        <Skeleton className="w-full h-full mt-4" />
      </>
    )}
  </div>
);

export const TableRowSkeleton: React.FC = () => (
  <div className="flex items-center justify-between px-6 py-3 border-b border-slate-200">
    <div className="flex items-center gap-4">
      <Skeleton className="w-10 h-10" variant="circle" />
      <div className="space-y-2">
        <Skeleton className="w-32 h-4" />
        <Skeleton className="w-24 h-3" />
      </div>
    </div>
    <div className="flex gap-6">
      <Skeleton className="w-20 h-8" />
      <Skeleton className="w-20 h-8" />
      <Skeleton className="w-10 h-10" />
    </div>
  </div>
);

export const ListSkeleton: React.FC<{ count?: number }> = ({ count = 3 }) => (
  <div className="space-y-4">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="flex items-center gap-4 card p-4">
        <Skeleton className="w-10 h-10" variant="rect" />
        <div className="flex-1 space-y-2">
          <Skeleton className="w-1/3 h-4" />
          <Skeleton className="w-1/4 h-3" />
        </div>
        <Skeleton className="w-8 h-8 rounded-lg" />
      </div>
    ))}
  </div>
);

export const ChartSkeleton: React.FC = () => (
  <div className="w-full h-48 flex items-end gap-3 px-4 py-6 bg-slate-50/50 rounded-lg border border-slate-200">
    {[60, 40, 80, 50, 70, 90, 45].map((h, i) => (
      <div key={i} className="flex-1 skeleton rounded-t-sm" style={{ height: `${h}%` }} />
    ))}
  </div>
);

/** Stands in for a dashboard: header, strip of figures, then two columns of panels. */
export const PageSkeleton: React.FC<{ stats?: number }> = ({ stats = 4 }) => (
  <div role="status" aria-label="Loading" className="space-y-6 pb-12">
    <div className="flex items-center justify-between gap-4">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-40" />
      </div>
      <Skeleton className="hidden h-10 w-32 md:block" />
    </div>
    <div className="card flex divide-x divide-slate-200 overflow-hidden">
      {Array.from({ length: stats }).map((_, i) => (
        <div key={i} className={`flex-1 space-y-3 p-4 ${i > 1 ? 'hidden md:block' : ''}`}>
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-6 w-16" />
        </div>
      ))}
    </div>
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <CardSkeleton height="h-80 lg:col-span-2" />
      <CardSkeleton height="h-80">
        <Skeleton className="mb-2 h-6 w-1/2" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="h-8 w-8" variant="circle" />
            <Skeleton className="h-4 flex-1" />
          </div>
        ))}
      </CardSkeleton>
    </div>
  </div>
);

/** Stands in for a card holding a table. */
export const TableSkeleton: React.FC<{ rows?: number }> = ({ rows = 6 }) => (
  <div role="status" aria-label="Loading" className="card overflow-hidden">
    {Array.from({ length: rows }).map((_, i) => (
      <TableRowSkeleton key={i} />
    ))}
  </div>
);
