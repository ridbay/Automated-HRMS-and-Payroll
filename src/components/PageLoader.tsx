import React from "react";
import { Loader2 } from "lucide-react";

export const PageLoader: React.FC = () => (
  <div role="status" aria-label="Loading" className="flex min-h-[50vh] flex-1 items-center justify-center">
    <Loader2 className="animate-spin text-slate-400" size={24} />
  </div>
);

export default PageLoader;
