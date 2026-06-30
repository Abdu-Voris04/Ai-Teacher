"use client";
import { BarChart2, TrendingUp, BookOpen, MessageSquare, Flame, Trophy, FileText, Brain } from "lucide-react";
import { useDashboardStats } from "@/hooks/useData";
import { Card, Badge, Spinner, ProgressBar } from "@/components/ui";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, Legend,
} from "recharts";
import { format } from "date-fns";

const PIE_COLORS = ["#3d57ff", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

export default function AnalyticsPage() {
  const { data: stats, isLoading } = useDashboardStats();

  if (isLoading) return (
    <div className="flex items-center justify-center h-64"><Spinner className="w-8 h-8" /></div>
  );

  const quizHistory = (stats?.quizzes.recent_results ?? [])
    .slice().reverse()
    .map((r: any, i: number) => ({
      name: `Q${i + 1}`,
      score: r.score,
      title: r["quiz__title"] ?? "Quiz",
      date: format(new Date(r.completed_at), "MMM d"),
    }));

  const docTypeData = (stats?.documents.by_type ?? []).map((d: any) => ({
    name: d.file_type.toUpperCase(),
    value: d.count,
  }));

  const summaryCards = [
    { icon: FileText, label: "Total Documents", value: stats?.documents.total ?? 0, sub: `${stats?.documents.this_month ?? 0} this month`, color: "blue" },
    { icon: Brain, label: "Quizzes Taken", value: stats?.quizzes.total_taken ?? 0, sub: `Avg ${stats?.quizzes.average_score ?? 0}%`, color: "purple" },
    { icon: BookOpen, label: "Cards Mastered", value: stats?.flashcards.mastered ?? 0, sub: `${stats?.flashcards.total_reviewed ?? 0} total reviewed`, color: "green" },
    { icon: MessageSquare, label: "AI Questions", value: stats?.chats.total_questions ?? 0, sub: `${stats?.chats.total_sessions ?? 0} chat sessions`, color: "amber" },
    { icon: Flame, label: "Study Streak", value: stats?.study_streak ?? 0, sub: "consecutive days", color: "red" },
    { icon: Trophy, label: "Best Score", value: `${stats?.quizzes.best_score ?? 0}%`, sub: "all-time quiz high", color: "amber" },
  ];

  const cardColors: Record<string, string> = {
    blue: "bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400",
    purple: "bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400",
    green: "bg-green-50 dark:bg-green-950 text-green-600 dark:text-green-400",
    amber: "bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400",
    red: "bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400",
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Analytics</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">Your learning progress at a glance</p>
      </div>

      {/* Summary grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {summaryCards.map(({ icon: Icon, label, value, sub, color }) => (
          <Card key={label} className="flex items-center gap-4">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${cardColors[color]}`}>
              <Icon size={22} />
            </div>
            <div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white">{value}</div>
              <div className="text-xs text-slate-500 font-medium">{label}</div>
              <div className="text-xs text-slate-400">{sub}</div>
            </div>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Quiz score trend */}
        <Card>
          <h2 className="font-semibold text-slate-800 dark:text-slate-200 mb-4">Quiz Score Trend</h2>
          {quizHistory.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={quizHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                <Tooltip
                  formatter={(v: any) => [`${v}%`, "Score"]}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.title ?? ""}
                />
                <Line type="monotone" dataKey="score" stroke="#3d57ff" strokeWidth={2.5}
                  dot={{ r: 4, fill: "#3d57ff" }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">No quiz data yet</div>
          )}
        </Card>

        {/* Documents by type */}
        <Card>
          <h2 className="font-semibold text-slate-800 dark:text-slate-200 mb-4">Document Types</h2>
          {docTypeData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={docTypeData} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                  paddingAngle={4} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}>
                  {docTypeData.map((_: any, i: number) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">No documents yet</div>
          )}
        </Card>

        {/* Score bar chart */}
        <Card className="lg:col-span-2">
          <h2 className="font-semibold text-slate-800 dark:text-slate-200 mb-4">Quiz Scores Overview</h2>
          {quizHistory.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={quizHistory} barSize={32}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                <Tooltip formatter={(v: any) => [`${v}%`, "Score"]} labelFormatter={(_, p) => p?.[0]?.payload?.title ?? ""} />
                <Bar dataKey="score" fill="#3d57ff" radius={[6, 6, 0, 0]}>
                  {quizHistory.map((_: any, i: number) => (
                    <Cell key={i} fill={_.score >= 80 ? "#10b981" : _.score >= 60 ? "#f59e0b" : "#ef4444"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-40 flex items-center justify-center text-slate-400 text-sm">
              Take quizzes to see your score history
            </div>
          )}
        </Card>
      </div>

      {/* Flashcard mastery breakdown */}
      <Card>
        <h2 className="font-semibold text-slate-800 dark:text-slate-200 mb-4">Flashcard Progress</h2>
        <div className="grid sm:grid-cols-2 gap-6">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-500">Total Reviewed</span>
              <span className="font-semibold">{stats?.flashcards.total_reviewed ?? 0}</span>
            </div>
            <ProgressBar value={stats?.flashcards.total_reviewed ?? 0} max={Math.max(stats?.flashcards.total_reviewed ?? 1, 1)} />
          </div>
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-500">Mastered</span>
              <span className="font-semibold text-green-600">{stats?.flashcards.mastered ?? 0}</span>
            </div>
            <ProgressBar value={stats?.flashcards.mastered ?? 0} max={Math.max(stats?.flashcards.total_reviewed ?? 1, 1)} />
          </div>
        </div>
      </Card>

      {/* Plan badge */}
      <Card className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-slate-800 dark:text-slate-200">Current Plan</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {stats?.plan === "pro" ? "You have unlimited access to all features." : "Upgrade to Pro for unlimited uploads and AI chats."}
          </p>
        </div>
        <Badge color={stats?.plan === "pro" ? "amber" : "slate"} className="text-sm px-3 py-1">
          {(stats?.plan ?? "FREE").toUpperCase()}
        </Badge>
      </Card>
    </div>
  );
}
