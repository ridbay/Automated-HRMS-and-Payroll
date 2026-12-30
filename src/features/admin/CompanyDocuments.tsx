import React, { useState } from "react";
import {
  Plus,
  Trash2,
  FileText,
  Paperclip,
  RefreshCw,
  X,
  Sparkles,
} from "lucide-react";
import { useCompanyDocuments, useCreateCompanyDocument, useDeleteCompanyDocument } from "../../api/companyDocument.client";
import { usePopup } from "../../components/PopupProvider";
import { formatDate } from "../../utils/formatDate";

const CompanyDocuments: React.FC = () => {
  const { data: documents = [], isLoading } = useCompanyDocuments();
  const createDocument = useCreateCompanyDocument();
  const deleteDocument = useDeleteCompanyDocument();
  const { confirm, alert: popupAlert } = usePopup();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const resetForm = () => {
    setTitle("");
    setContent("");
    setFile(null);
    setFormError(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
  };

  const handleSubmit = () => {
    if (!title.trim()) {
      setFormError("Title is required.");
      return;
    }
    if (!content.trim() && !file) {
      setFormError("Add content or attach a file for the AI assistant to read.");
      return;
    }
    setFormError(null);
    createDocument.mutate(
      { title: title.trim(), content: content.trim(), file },
      {
        onSuccess: () => {
          setIsModalOpen(false);
          resetForm();
        },
        onError: (err: any) => setFormError(err.message || "Failed to upload document."),
      }
    );
  };

  const handleDelete = async (id: string, docTitle: string) => {
    if (!(await confirm(`Delete "${docTitle}"? The AI assistant will no longer be able to answer from it.`, "Delete Document"))) return;
    deleteDocument.mutate(id, {
      onError: (err: any) => popupAlert(err.message || "Failed to delete document.", "Error"),
    });
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Knowledge base</h1>
          <p className="mt-1 text-sm text-slate-500">
            Documents here are searchable by the AI Assistant — employees can ask about company policy and get answers sourced from what you upload.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="btn btn-primary"
        >
          <Plus size={16} /> New Document
        </button>
      </div>

      <div className="bg-white rounded-xl p-6 border border-slate-200">
        <div className="flex items-center gap-2 mb-6">
          <Sparkles className="text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">Documents the AI Assistant Can Read</h2>
        </div>

        {isLoading ? (
          <div className="py-12 flex justify-center text-indigo-600">
            <RefreshCw className="animate-spin" size={24} />
          </div>
        ) : documents.length === 0 ? (
          <div className="py-12 text-center text-slate-500">
            <FileText size={24} className="mx-auto mb-4 opacity-40" />
            <p className="text-sm font-medium">No documents uploaded yet.</p>
            <p className="text-xs mt-1">Add your employee handbook, policies, or FAQs so the AI assistant can answer questions about them.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {documents.map((doc: any) => (
              <div key={doc.id} className="py-4 flex items-start justify-between gap-4 group">
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center shrink-0">
                    <FileText size={16} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 truncate">{doc.title}</h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{doc.content}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs font-medium text-slate-500">
                      <span>By {doc.uploadedByName || "Unknown"}</span>
                      <span>{formatDate(doc.createdAt)}</span>
                      {doc.fileName && (
                        <span className="flex items-center gap-1">
                          <Paperclip size={16} /> {doc.fileName}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button aria-label="Delete" title="Delete"
                  onClick={() => handleDelete(doc.id, doc.title)}
                  className="btn btn-ghost btn-icon btn-sm opacity-0 group-hover:opacity-100 shrink-0"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-modal flex items-center justify-center bg-slate-900/40 p-4">
          <div className="bg-white rounded-xl p-6 max-w-lg w-full shadow-xl max-h-dialog overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-base font-semibold text-slate-900">New Document</h3>
              <button
                onClick={() => { setIsModalOpen(false); resetForm(); }}
                className="btn btn-ghost btn-icon btn-sm"
              >
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div className="mb-6 p-4 bg-rose-50 border border-rose-100 text-rose-600 rounded-xl text-xs font-medium">
                {formError}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="label mb-1 block">Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Remote Work Policy"
                  className="field"
                />
              </div>
              <div>
                <label className="label mb-1 block">
                  Attach document <span className="normal-case font-medium text-slate-500">— PDF, DOCX, TXT, etc.</span>
                </label>
                <input
                  type="file"
                  onChange={handleFileChange}
                  className="w-full text-xs font-medium text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100"
                />
                <p className="text-xs text-slate-500 font-medium mt-2">
                  The AI assistant automatically extracts and indexes the file's contents — no need to retype anything. New uploads can take a few minutes to become searchable.
                </p>
              </div>
              <div>
                <label className="label mb-1 block">
                  Content <span className="normal-case font-medium text-slate-500">— optional if you attached a file above</span>
                </label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={8}
                  placeholder="Paste or type the policy text here, or skip this if you attached a file..."
                  className="field resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => { setIsModalOpen(false); resetForm(); }}
                className="btn btn-ghost"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={createDocument.isPending}
                className="btn btn-primary"
              >
                <Plus size={16} /> {createDocument.isPending ? "Uploading..." : "Add Document"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompanyDocuments;
