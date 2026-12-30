import { humanize } from '../../utils/humanize';
import React, { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  ZoomIn,
  ZoomOut,
  Maximize,
  ChevronDown,
  ChevronUp,
  MapPin,
  Mail,
  User,
  Phone,
  List,
  Network,
} from "lucide-react";
import { Employee } from "../../types/index";
import { useDirectory } from "../../api/client";
import { Avatar } from "../../components/ui";

// --- Types ---
interface TreeNode extends Employee {
  children?: TreeNode[];
}

// --- Helper Functions ---
const buildTree = (
  employees: Employee[],
  managerId: string | null = null,
): TreeNode[] => {
  return employees
    .filter((e) =>
      managerId
        ? e.managerId === managerId
        : !e.managerId || e.managerName === "CEO" || !e.managerName,
    )
    .map((e) => ({
      ...e,
      children: buildTree(employees, e.id),
    }));
};

// --- Recursive Node Component ---
const OrgNode: React.FC<{
  node: TreeNode;
  depth: number;
  onSelect: (node: TreeNode) => void;
}> = ({ node, depth, onSelect }) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const hasChildren = node.children && node.children.length > 0;

  return (
    <div className="flex flex-col items-center">
      {/* Node Card */}
      <motion.div
        layout
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(node);
        }}
        className={`
          relative w-64 bg-white rounded-xl border border-slate-200 p-4 pt-6 cursor-pointer
          flex flex-col items-center text-center z-10 hover:border-indigo-300 transition-colors
          
        `}
      >
        <Avatar name={[node.name, node.lastName].filter(Boolean).join(" ")} src={node.avatar} size="lg" />
        <h3 className="font-semibold text-slate-900 text-sm">
          {node.name} {node.lastName}
        </h3>
        <p className="text-xs font-medium text-slate-500 mt-1 mb-2">
          {humanize(node.role)}
        </p>
        {node.location && (
          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
          <MapPin size={16} /> {node.location.split(",")[0]}
        </div>
        )}

        {/* Expand/Collapse Toggle */}
        {hasChildren && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(!isExpanded);
            }}
            className="absolute -bottom-3 w-6 h-6 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-500 hover:text-indigo-600 z-20"
          >
            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        )}
      </motion.div>

      {/* Connection Line */}
      {hasChildren && isExpanded && (
        <div className="flex flex-col items-center w-full">
          <div className="w-px h-8 bg-slate-300"></div>
          <div className="relative flex justify-center gap-6 pt-4 border-t border-slate-300 w-full px-4">
            {node.children?.map((child) => (
              <div
                key={child.id}
                className="flex flex-col items-center relative"
              >
                {/* Vertical line connecting to the horizontal parent line */}
                <div className="absolute -top-4 w-px h-4 bg-slate-300"></div>
                <OrgNode node={child} depth={depth + 1} onSelect={onSelect} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// --- Main Component ---
const Directory: React.FC = () => {
  const [scale, setScale] = useState(1);
  const [selectedNode, setSelectedNode] = useState<TreeNode | null>(null);
  const [viewMode, setViewMode] = useState<"tree" | "list">("tree");
  const [searchQuery, setSearchQuery] = useState("");
  
  const constraintsRef = useRef<HTMLDivElement>(null);

  const { data: employees = [], isLoading } = useDirectory();

  const filteredEmployees = employees.filter((emp: any) => 
    `${emp.name} ${emp.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.role?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.department?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const orgData = buildTree(filteredEmployees);

  return (
    <div className="space-y-6 pb-12">
      {/* Header and Controls */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Company directory</h1>
          <p className="mt-1 text-sm text-slate-500">
            {employees.length} people
          </p>
        </div>
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
            <input 
              type="text"
              placeholder="Search people..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="field pl-12"
            />
          </div>
          <div className="flex bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => setViewMode("tree")}
              aria-label="Org chart"
              aria-pressed={viewMode === "tree"}
              title="Org chart"
              className={`p-2 rounded-lg transition-all ${
                viewMode === "tree" ? "bg-white text-indigo-600" : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <Network size={20} />
            </button>
            <button
              onClick={() => setViewMode("list")}
              aria-label="List"
              aria-pressed={viewMode === "list"}
              title="List"
              className={`p-2 rounded-lg transition-all ${
                viewMode === "list" ? "bg-white text-indigo-600" : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <List size={20} />
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        </div>
      ) : viewMode === "tree" ? (
        <div className="h-canvas relative overflow-hidden bg-slate-50/50 rounded-xl border border-slate-200">
          {/* Controls */}
          <div className="absolute top-6 left-6 z-30 flex flex-col gap-2">
            <div className="bg-white p-2 rounded-lg flex flex-col gap-2">
              <button
                onClick={() => setScale((s) => Math.min(s + 0.1, 2))}
                aria-label="Zoom in"
                title="Zoom in"
                className="btn btn-ghost btn-icon btn-sm"
              >
                <ZoomIn size={20} />
              </button>
              <button
                onClick={() => setScale((s) => Math.max(s - 0.1, 0.5))}
                aria-label="Zoom out"
                title="Zoom out"
                className="btn btn-ghost btn-icon btn-sm"
              >
                <ZoomOut size={20} />
              </button>
              <button
                onClick={() => setScale(1)}
                aria-label="Reset zoom"
                title="Reset zoom"
                className="btn btn-ghost btn-icon btn-sm"
              >
                <Maximize size={20} />
              </button>
            </div>
          </div>

          {/* Draggable Canvas */}
          <motion.div
            ref={constraintsRef}
            className="w-full h-full cursor-grab active:cursor-grabbing"
          >
            <motion.div
              drag
              dragConstraints={constraintsRef}
              className="w-full min-h-full flex justify-center pt-12 pb-12"
              style={{ scale }}
            >
              <div className="flex gap-6">
                {orgData.map((node) => (
                  <OrgNode
                    key={node.id}
                    node={node}
                    depth={0}
                    onSelect={setSelectedNode}
                  />
                ))}
              </div>
            </motion.div>
          </motion.div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="py-3 px-6 text-xs font-medium text-slate-500 border-b border-slate-200">Employee</th>
                  <th className="py-3 px-6 text-xs font-medium text-slate-500 border-b border-slate-200">Role & Dept</th>
                  <th className="py-3 px-6 text-xs font-medium text-slate-500 border-b border-slate-200">Contact</th>
                  <th className="py-3 px-6 text-xs font-medium text-slate-500 border-b border-slate-200">Manager</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp: any) => (
                  <tr key={emp.id} className="hover:bg-slate-50/50 transition-colors border-b border-slate-200 last:border-0 cursor-pointer" onClick={() => setSelectedNode(emp)}>
                    <td className="py-3 px-6">
                      <div className="flex items-center gap-4">
                        <Avatar name={[emp.name, emp.lastName].filter(Boolean).join(" ")} src={emp.avatar} />
                        <div>
                          <p className="font-medium text-slate-900 text-sm">{emp.name} {emp.lastName}</p>
                          <p className="text-xs text-slate-500 font-medium">{emp.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-6">
                      <p className="font-medium text-slate-700 text-sm">{humanize(emp.role)}</p>
                      <p className="text-xs text-slate-500 font-medium">{emp.department}</p>
                    </td>
                    <td className="py-3 px-6">
                      <div className="flex flex-col gap-1 text-xs font-medium text-slate-600">
                        <span className="flex items-center gap-2"><Mail size={16} className="text-slate-500"/> {emp.email}</span>
                        {emp.phone && <span className="flex items-center gap-2"><Phone size={16} className="text-slate-500"/> {emp.phone}</span>}
                      </div>
                    </td>
                    <td className="py-3 px-6">
                      {emp.managerName ? (
                        <div className="inline-flex items-center gap-2 px-3 py-2 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium">
                          <User size={16} className="text-slate-500"/> {emp.managerName}
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-slate-500">None</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Employee Detail Slide-over */}
      <AnimatePresence>
        {selectedNode && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedNode(null)}
              className="fixed inset-0 bg-slate-900/40 z-40"
            />
            <motion.div
              layoutId={selectedNode.id}
              className="fixed top-4 right-4 bottom-4 w-96 bg-white rounded-xl shadow-lg z-50 p-6 overflow-y-auto border border-slate-200"
            >
              <div className="flex flex-col items-center text-center mt-6">
                <Avatar name={[selectedNode.name, selectedNode.lastName].filter(Boolean).join(" ")} src={selectedNode.avatar} size="lg" />
                <h2 className="text-xl font-semibold text-slate-900">
                  {selectedNode.name} {selectedNode.lastName}
                </h2>
                <p className="text-sm font-medium text-slate-500 mt-2">
                  {humanize(selectedNode.role)}
                </p>
                <p className="text-xs font-medium text-slate-500 mt-1">
                  {selectedNode.department}
                </p>
              </div>

              <div className="mt-6 space-y-6">
                <div className="p-4 bg-slate-50 rounded-lg flex items-center gap-4">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-indigo-600">
                    <Mail size={16} />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Email
                    </p>
                    <p className="text-xs font-medium text-slate-700">
                      {selectedNode.email}
                    </p>
                  </div>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg flex items-center gap-4">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-emerald-700">
                    <Phone size={16} />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Phone
                    </p>
                    <p className="text-xs font-medium text-slate-700">
                      {selectedNode.phone || "N/A"}
                    </p>
                  </div>
                </div>
                <div className="p-4 bg-slate-50 rounded-lg flex items-center gap-4">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center text-amber-700">
                    <User size={16} />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Manager
                    </p>
                    <p className="text-xs font-medium text-slate-700">
                      {selectedNode.managerName || "None"}
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setSelectedNode(null)}
                className="btn btn-primary mt-6 w-full"
              >
                Close Details
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Directory;
