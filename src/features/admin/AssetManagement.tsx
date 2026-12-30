import { humanize } from '../../utils/humanize';
import React, { useState } from "react";
import {
  Box,
  Monitor,
  Laptop,
  Smartphone,
  Car,
  Search,
  Filter,
  Download,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { useDirectory } from "../../api/client";
import { useAdminAssets, useDeleteAsset } from "../../api/asset.client";
import { useQueryClient } from "@tanstack/react-query";
import { AssetModal } from "./AssetModal";
import { StatStrip, Avatar } from "../../components/ui";

const AssetManagement: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("All");
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const { data: serverAssets, isLoading } = useAdminAssets();
  const { data: directory } = useDirectory();
  const employees = directory || [];
  const deleteAsset = useDeleteAsset();
  const allAssets = serverAssets || [];

  const assets = allAssets.filter((asset: any) => {
    const matchesSearch = asset.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const matchesCategory =
      filterCategory === "All" || asset.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const stats = [
    {
      label: "Total Assets",
      value: allAssets.length,
      sub: "Active Inventory",
      icon: <Box className="text-indigo-600" />,
      bg: "bg-indigo-50",
    },
    {
      label: "Total Value",
      value: `₦${(allAssets.reduce((acc: any, curr: any) => acc + (curr.value || 0), 0) / 1000000).toFixed(1)}M`,
      sub: "Depreciating Value",
      icon: <Clock className="text-emerald-700" />,
      bg: "bg-emerald-50",
    },
    {
      label: "Assigned",
      value: `${allAssets.length > 0 ? Math.round((allAssets.filter((a: any) => a.status === "Assigned").length / allAssets.length) * 100) : 0}%`,
      sub: "Utilization Rate",
      icon: <CheckCircle2 className="text-indigo-600" />,
      bg: "bg-indigo-50",
    },
    {
      label: "Maintenance",
      value: allAssets.filter((a: any) => a.status === "Maintenance").length,
      sub: "Needs Attention",
      icon: <AlertTriangle className="text-amber-700" />,
      bg: "bg-amber-50",
    },
  ];

  const getCategoryIcon = (cat: string) => {
    switch (cat) {
      case "Laptop":
        return <Laptop size={16} />;
      case "Monitor":
        return <Monitor size={16} />;
      case "Phone":
        return <Smartphone size={16} />;
      case "Vehicle":
        return <Car size={16} />;
      default:
        return <Box size={16} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Available":
        return "bg-emerald-100 text-emerald-700";
      case "Assigned":
        return "bg-indigo-100 text-indigo-700";
      case "Maintenance":
        return "bg-amber-100 text-amber-700";
      case "Retired":
        return "bg-slate-100 text-slate-500";
      default:
        return "bg-slate-100 text-slate-700";
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Assets
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage company hardware, licenses, and vehicles.
          </p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="btn btn-primary"
        >
          <Plus size={16} /> Add New Asset
        </button>
      </div>

      {/* Stats Grid */}
      <StatStrip items={stats.map((s) => ({ label: s.label, value: s.value, hint: s.sub }))} />

      {/* Main Content */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {/* Toolbar */}
        <div className="p-6 border-b border-slate-200 flex flex-col md:flex-row gap-4 justify-between items-center bg-slate-50/50">
          <div className="tabs">
            {["All", "Laptop", "Monitor", "Phone", "Vehicle"].map((cat) => (
              <button
                key={cat}
                onClick={() => setFilterCategory(cat)}
                className={`tab ${filterCategory === cat ? "tab-active" : ""}`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <input
                type="text"
                placeholder="Search serial, name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="field pl-12"
              />
              <Search
                className="absolute left-3 top-3 text-slate-500"
                size={16}
              />
            </div>
            <button className="btn btn-ghost btn-icon btn-sm">
              <Filter size={16} />
            </button>
            <button className="btn btn-ghost btn-icon btn-sm">
              <Download size={16} />
            </button>
          </div>
        </div>

        {/* Assets List */}
        <div className="divide-y divide-slate-200">
          {assets.map((asset) => {
            const assignee = employees.find(
              (e: any) => e.id === (asset.assignedTo || asset.employeeId),
            );

            return (
              <div
                key={asset.id}
                className="p-6 hover:bg-slate-50/50 transition-colors flex flex-col md:flex-row items-center gap-6 group"
              >
                {/* Asset Image/Icon */}
                <div className="w-16 h-16 bg-slate-100 rounded-lg flex items-center justify-center shrink-0 overflow-hidden relative">
                  {asset.image ? (
                    <img
                      src={asset.image}
                      className="w-full h-full object-cover"
                      alt={asset.name}
                    />
                  ) : (
                    <div className="text-slate-500">
                      {getCategoryIcon(asset.category)}
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0 text-center md:text-left">
                  <div className="flex items-center justify-center md:justify-start gap-2 mb-1">
                    <h3 className="text-sm font-semibold text-slate-900 truncate">
                      {asset.name}
                    </h3>
                    <span
                      className={`px-2 py-1 rounded-sm text-xs font-medium ${getStatusColor(
                        asset.status,
                      )}`}
                    >
                      {humanize(asset.status)}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-500">
                    SN: {asset.serialNumber} • Purchased:{" "}
                    {new Date(asset.purchaseDate).toLocaleDateString()}
                  </p>
                </div>

                {/* Assignee */}
                <div className="flex flex-col items-center md:items-end w-40">
                  {assignee ? (
                    <div className="flex items-center gap-2">
                      <Avatar name={assignee.name} src={assignee.avatar} size="sm" />
                      <div className="text-right">
                        <p className="text-xs font-medium text-slate-700">
                          {assignee.name}
                        </p>
                        <p className="text-xs text-slate-500 font-medium">
                          {assignee.department}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs font-medium text-slate-400">
                      Unassigned
                    </span>
                  )}
                </div>

                {/* Value */}
                <div className="text-right w-24 hidden md:block">
                  <p className="text-xs font-semibold text-slate-900 tabular-nums">
                    ₦{asset.value.toLocaleString()}
                  </p>
                  <p className="text-xs font-medium text-slate-500">
                    Value
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button className="btn btn-ghost btn-icon btn-sm">
                    <RefreshCw size={16} />
                  </button>
                  <button 
                    onClick={() => {
                      if (window.confirm('Are you sure you want to delete this asset?')) {
                        deleteAsset.mutate(asset.id);
                      }
                    }}
                    className="btn btn-ghost btn-icon btn-sm"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <AssetModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        employees={employees}
      />
    </div>
  );
};

export default AssetManagement;
