"use client";
import { useState } from "react";
import { Calendar, CheckCircle, Clock, Plus, ChevronDown, ChevronUp, Play } from "lucide-react";
import { usePlans, usePlan, useGeneratePlan, useDocuments } from "@/hooks/useData";
import { plansAPI } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { Button, Card, Badge, Spinner, EmptyState, Modal, Select } from "@/components/ui";
import { StudyPlan, Document } from "@/types";
import { clsx } from "clsx";
import toast from "react-hot-toast";

export default function PlannerPage() {
  const { data: plans = [], isLoading } = usePlans();
  const { data: docs = [] } = useDocuments();
  const generatePlan = useGeneratePlan();
  const qc = useQueryClient();

  const [showGenerate, setShowGenerate] = useState(false);
  const [activePlanId, setActivePlanId] = useState<number | null>(null);
  const [genOptions, setGenOptions] = useState({ document_id: "", plan_type: "weekly", exam_date: "" });

  const readyDocs = (docs as Document[]).filter((d) => d.status === "ready");

  const handleGenerate = async () => {
    if (!genOptions.document_id) { toast.error("Select a document."); return; }
    try {
      const plan = await generatePlan.mutateAsync({
        docId: Number(genOptions.document_id),
        data: { plan_type: genOptions.plan_type, exam_date: genOptions.exam_date || undefined },
      });
      setActivePlanId(plan.id);
      setShowGenerate(false);
    } catch {}
  };

  const handleDeletePlan = async (id: number) => {
    await plansAPI.delete(id);
    qc.invalidateQueries({ queryKey: ["plans"] });
    if (activePlanId === id) setActivePlanId(null);
    toast.success("Plan deleted.");
  };

  const activePlan = activePlanId ? (plans as StudyPlan[]).find((p) => p.id === activePlanId) : null;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Study Planner</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">AI-generated personalized plans</p>
        </div>
        <Button icon={<Plus size={16} />} onClick={() => setShowGenerate(true)}>New Plan</Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : plans.length === 0 ? (
        <EmptyState icon={<Calendar size={48} />} title="No study plans yet"
          description="Generate a personalized daily, weekly, or exam-prep plan from any document."
          action={<Button onClick={() => setShowGenerate(true)}>Generate Plan</Button>} />
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Plan list */}
          <div className="space-y-3">
            {(plans as StudyPlan[]).map((plan) => (
              <Card key={plan.id}
                className={clsx("cursor-pointer hover:shadow-md transition-all", activePlanId === plan.id && "ring-2 ring-primary-500")}
                onClick={() => setActivePlanId(plan.id)}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-sm truncate">{plan.title}</h3>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge color={plan.plan_type === "exam_prep" ? "red" : plan.plan_type === "weekly" ? "blue" : "green"}>
                        {plan.plan_type.replace("_", " ")}
                      </Badge>
                      <span className="text-xs text-slate-400">{plan.sessions?.length ?? 0} sessions</span>
                    </div>
                    {plan.exam_date && (
                      <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                        📅 Exam: {new Date(plan.exam_date).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); handleDeletePlan(plan.id); }}
                    className="text-slate-300 hover:text-red-500 transition-colors text-xs px-1">✕</button>
                </div>
              </Card>
            ))}
          </div>

          {/* Active plan detail */}
          <div className="lg:col-span-2">
            {activePlan ? (
              <PlanDetail plan={activePlan} />
            ) : (
              <Card className="flex items-center justify-center h-48 text-slate-400 text-sm">
                Select a plan to view details
              </Card>
            )}
          </div>
        </div>
      )}

      {/* Generate modal */}
      <Modal open={showGenerate} onClose={() => setShowGenerate(false)} title="Generate Study Plan">
        <div className="space-y-4">
          <Select label="Document" value={genOptions.document_id}
            onChange={(v) => setGenOptions((o) => ({ ...o, document_id: v }))}
            options={[{ value: "", label: "Select a document…" }, ...readyDocs.map((d) => ({ value: String(d.id), label: d.title }))]} />
          <Select label="Plan Type" value={genOptions.plan_type}
            onChange={(v) => setGenOptions((o) => ({ ...o, plan_type: v }))}
            options={[
              { value: "daily", label: "Daily Plan (1 day)" },
              { value: "weekly", label: "Weekly Plan (1 week)" },
              { value: "exam_prep", label: "Exam Preparation" },
            ]} />
          {genOptions.plan_type === "exam_prep" && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Exam Date (optional)</label>
              <input type="date" className="input" value={genOptions.exam_date}
                onChange={(e) => setGenOptions((o) => ({ ...o, exam_date: e.target.value }))} />
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setShowGenerate(false)}>Cancel</Button>
            <Button className="flex-1" loading={generatePlan.isPending} onClick={handleGenerate}>Generate</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ── Plan Detail ───────────────────────────────────────────────────────────────
function PlanDetail({ plan }: { plan: StudyPlan }) {
  const [expanded, setExpanded] = useState<number | null>(0);

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">{plan.title}</h2>
        {plan.overview && <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{plan.overview}</p>}
      </div>

      <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
        {(plan.sessions ?? []).map((session: any, i: number) => (
          <div key={i} className="border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
            <button
              className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 dark:hover:bg-surface-700 transition-colors"
              onClick={() => setExpanded(expanded === i ? null : i)}>
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center text-xs font-bold text-primary-700 dark:text-primary-300">
                  {i + 1}
                </div>
                <div className="text-left">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{session.day}</p>
                  <p className="text-xs text-slate-500 truncate max-w-[200px]">{session.topic}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Clock size={11} /> {session.duration_min}m
                </span>
                {expanded === i ? <ChevronUp size={14} className="text-slate-400" /> : <ChevronDown size={14} className="text-slate-400" />}
              </div>
            </button>
            {expanded === i && session.tasks?.length > 0 && (
              <div className="px-4 pb-3 pt-1 bg-slate-50 dark:bg-surface-700/50 border-t border-slate-200 dark:border-slate-700">
                <ul className="space-y-1.5">
                  {session.tasks.map((task: string, j: number) => (
                    <li key={j} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
                      <CheckCircle size={12} className="text-green-500 flex-shrink-0 mt-0.5" />
                      {task}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}
