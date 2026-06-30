"use client";
import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import {
  FileText, Upload, Trash2, Eye, Brain, BookOpen,
  Calendar, AlertCircle, CheckCircle, Clock, Loader,
} from "lucide-react";
import { useDocuments, useUploadDocument, useDeleteDocument } from "@/hooks/useData";
import { useQueryClient } from "@tanstack/react-query";
import { documentsAPI } from "@/lib/api";
import { Button, Card, Badge, Spinner, EmptyState, Modal } from "@/components/ui";
import { Document } from "@/types";
import { formatDistanceToNow } from "date-fns";
import toast from "react-hot-toast";

const FILE_ICONS: Record<string, string> = { pdf: "🔴", docx: "🔵", pptx: "🟠", txt: "⚫" };
const STATUS_CONFIG = {
  uploading: { color: "slate" as const, icon: Loader, label: "Uploading…" },
  processing: { color: "blue" as const, icon: Clock, label: "Processing…" },
  ready: { color: "green" as const, icon: CheckCircle, label: "Ready" },
  error: { color: "red" as const, icon: AlertCircle, label: "Error" },
};

function formatBytes(b: number) {
  if (b < 1024) return `${b} B`;
  if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1048576).toFixed(1)} MB`;
}

export default function DocumentsPage() {
  const { data: docs = [], isLoading, refetch } = useDocuments();
  const upload = useUploadDocument();
  const deleteDoc = useDeleteDocument();
  const router = useRouter();
  const qc = useQueryClient();

  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);

  // Poll while any doc is still processing
  useEffect(() => {
    const processing = docs.some((d: Document) => d.status === "uploading" || d.status === "processing");
    if (!processing) return;
    const id = setInterval(() => refetch(), 3000);
    return () => clearInterval(id);
  }, [docs]);

  const onDrop = useCallback(async (accepted: File[]) => {
    for (const file of accepted) {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", file.name.replace(/\.[^.]+$/, ""));
      await upload.mutateAsync(fd);
    }
  }, [upload]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "application/vnd.openxmlformats-officedocument.presentationml.presentation": [".pptx"],
      "text/plain": [".txt"],
    },
    maxSize: 50 * 1024 * 1024,
    onDropRejected: (files) => toast.error(`${files[0]?.errors[0]?.message || "File rejected."}`),
  });

  const confirmDelete = async () => {
    if (!deleteId) return;
    await deleteDoc.mutateAsync(deleteId);
    setDeleteId(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Documents</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{docs.length} document{docs.length !== 1 ? "s" : ""} uploaded</p>
        </div>
      </div>

      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all ${
          isDragActive
            ? "border-primary-500 bg-primary-50 dark:bg-primary-950"
            : "border-slate-300 dark:border-slate-600 hover:border-primary-400 hover:bg-slate-50 dark:hover:bg-surface-800"
        }`}
      >
        <input {...getInputProps()} />
        <Upload className={`w-10 h-10 mx-auto mb-3 ${isDragActive ? "text-primary-500" : "text-slate-400"}`} />
        <p className="font-medium text-slate-700 dark:text-slate-300">
          {isDragActive ? "Drop files here" : "Drag & drop files, or click to browse"}
        </p>
        <p className="text-xs text-slate-400 mt-1">PDF, DOCX, PPTX, TXT — up to 50 MB each</p>
      </div>

      {/* Document list */}
      {isLoading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : docs.length === 0 ? (
        <EmptyState
          icon={<FileText size={48} />}
          title="No documents yet"
          description="Upload your first study material above to get started."
        />
      ) : (
        <div className="grid gap-3">
          {docs.map((doc: Document) => {
            const status = STATUS_CONFIG[doc.status] ?? STATUS_CONFIG.ready;
            const StatusIcon = status.icon;
            return (
              <Card key={doc.id} className="flex items-center gap-4 p-4 hover:shadow-md transition-shadow">
                <div className="text-3xl flex-shrink-0">{FILE_ICONS[doc.file_type] ?? "📄"}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-slate-800 dark:text-slate-200 truncate">{doc.title}</h3>
                    <Badge color={status.color} className="flex items-center gap-1">
                      <StatusIcon size={11} className={doc.status === "processing" || doc.status === "uploading" ? "animate-spin" : ""} />
                      {status.label}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {doc.file_type.toUpperCase()} · {formatBytes(doc.file_size)}
                    {doc.word_count > 0 && ` · ${doc.word_count.toLocaleString()} words`}
                    · {formatDistanceToNow(new Date(doc.created_at), { addSuffix: true })}
                  </p>
                  {doc.status === "error" && (
                    <p className="text-xs text-red-500 mt-1">{doc.error_message}</p>
                  )}
                </div>
                {doc.status === "ready" && (
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Button variant="ghost" size="sm" icon={<Brain size={15} />}
                      onClick={() => router.push(`/dashboard/quiz?doc=${doc.id}`)}>
                      Quiz
                    </Button>
                    <Button variant="ghost" size="sm" icon={<BookOpen size={15} />}
                      onClick={() => router.push(`/dashboard/flashcards?doc=${doc.id}`)}>
                      Cards
                    </Button>
                    <Button variant="ghost" size="sm" icon={<Eye size={15} />}
                      onClick={() => router.push(`/dashboard/documents/${doc.id}`)}>
                      View
                    </Button>
                  </div>
                )}
                <Button variant="ghost" size="sm" className="text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950 flex-shrink-0"
                  icon={<Trash2 size={15} />} onClick={() => setDeleteId(doc.id)} />
              </Card>
            );
          })}
        </div>
      )}

      {/* Delete confirm modal */}
      <Modal open={!!deleteId} onClose={() => setDeleteId(null)} title="Delete Document">
        <p className="text-slate-600 dark:text-slate-400 mb-6">
          Are you sure? This will also delete all quizzes, flashcards, and analyses for this document.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={() => setDeleteId(null)}>Cancel</Button>
          <Button variant="danger" loading={deleteDoc.isPending} onClick={confirmDelete}>Delete</Button>
        </div>
      </Modal>
    </div>
  );
}
