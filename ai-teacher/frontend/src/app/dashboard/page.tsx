"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  FileText, Brain, BookOpen, MessageSquare, Calendar,
  TrendingUp, Flame, Trophy, Upload, ArrowRight, Clock,
} from "lucide-react";
import { useDashboardStats } from "@/hooks/useData";
import { useAuthStore } from "@/store/authStore";
import { Card, Badge, Spinner, ProgressBar } from "@/components/ui";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import { format } from "date-fns";

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { data: stats, isLoading } = useDashboardStats();
  const router = useRouter();

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <Spinner className="w-8 h-8" />
    </div>
  );

  const quizChartData = (stats?.quizzes.recent_results ?? [])
    .slice()
    .reverse()
    .map((r: any, i: number) => ({
      name: `#${i + 1}`,
      score: r.score,
      title: r["quiz__title"],
    }));

  const quickActions = [
    { icon: Upload, label: "Upload Document", href: "/dashboard/documents", color: "text-blue-500", bg: "bg-blue-50 dark:bg-blue-950" },
    { icon: Brain, label: "Generate Quiz", href: "/dashboard/quiz", color: "text-purple-500", bg: "bg-purple-50 dark:bg-purple-950" },
    { icon: BookOpen, label: "Study Flashcards", href: "/dashboard/flashcards", color: "text-green-500", bg: "bg-green-50 dark:bg-green-950" },
    { icon: MessageSquare, label: "Ask AI Tutor", href: "/dashboard/chat", color: "text-amber-500", bg: "bg-amber-50 dark:bg-amber-950" },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Good {getGreeting()}, {user?.first_name || user?.username} 👋
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">
          Here's your learning overview
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={FileText} label="Documents" value={stats?.documents.total ?? 0} sub={`+${stats?.documents.this_month ?? 0} this month`} color="blue" />
        <StatCard icon={Brain} label="Quizzes Taken" value={stats?.quizzes.total_taken ?? 0} sub={`Avg score ${stats?.quizzes.average_score ?? 0}%`} color="purple" />
        <StatCard icon={BookOpen} label="Cards Mastered" value={stats?.flashcards.mastered ?? 0} sub={`${stats?.flashcards.total_reviewed ?? 0} reviewed`} color="green" />
        <StatCard icon={Flame} label="Study Streak" value={stats?.study_streak ?? 0} sub="consecutive days" color="amber" />
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quiz score chart */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-slate-800 dark:text-slate-200">Quiz Score History</h2>
            <Link href="/dashboard/quiz" className="text-xs text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          {quizChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={quizChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" className="dark:stroke-slate-700" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                <Tooltip formatter={(v: any) => [`${v}%`, "Score"]} />
                <Line type="monotone" dataKey="score" stroke="#3d57ff" strokeWidth={2} dot={{ r: 4, fill: "#3d57ff" }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center text-slate-400 text-sm">
              Take your first quiz to see scores here
            </div>
          )}
        </Card>

        {/* Quick actions */}
        <Card>
          <h2 className="font-semibold text-slate-800 dark:text-slate-200 mb-4">Quick Actions</h2>
          <div className="space-y-2">
            {quickActions.map(({ icon: Icon, label, href, color, bg }) => (
              <Link key={href} href={href}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-surface-700 transition-colors group">
                <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center flex-shrink-0`}>
                  <Icon size={18} className={color} />
                </div>
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                  {label}
                </span>
                <ArrowRight size={14} className="ml-auto text-slate-300 group-hover:text-primary-400 transition-colors" />
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Documents by type */}
        <Card>
          <h2 className="font-semibold text-slate-800 dark:text-slate-200 mb-4">Documents by Type</h2>
          {stats?.documents.by_type?.length ? (
            <div className="space-y-3">
              {stats.documents.by_type.map((d: any) => (
                <div key={d.file_type}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-600 dark:text-slate-400 uppercase font-medium">{d.file_type}</span>
                    <span className="text-slate-500">{d.count}</span>
                  </div>
                  <ProgressBar value={d.count} max={stats.documents.total} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400">No documents uploaded yet.</p>
          )}
        </Card>

        {/* AI Usage */}
        <Card>
          <h2 className="font-semibold text-slate-800 dark:text-slate-200 mb-4">AI Activity</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <MessageSquare size={16} className="text-amber-500" />
                Chat sessions
              </div>
              <span className="font-semibold">{stats?.chats.total_sessions ?? 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <TrendingUp size={16} className="text-blue-500" />
                Questions asked
              </div>
              <span className="font-semibold">{stats?.chats.total_questions ?? 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <Trophy size={16} className="text-purple-500" />
                Best quiz score
              </div>
              <span className="font-semibold">{stats?.quizzes.best_score ?? 0}%</span>
            </div>
            <div className="pt-3 border-t border-slate-100 dark:border-slate-700">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-slate-500">Current plan</span>
                <Badge color={stats?.plan === "pro" ? "amber" : "slate"}>
                  {(stats?.plan ?? "free").toUpperCase()}
                </Badge>
              </div>
              {stats?.plan === "free" && (
                <p className="text-xs text-slate-400 mt-1">
                  <Link href="/dashboard/settings" className="text-primary-600 hover:underline">Upgrade to Pro</Link> for unlimited uploads & chats.
                </p>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, color }: any) {
  const colors: Record<string, string> = {
    blue: "bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400",
    purple: "bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400",
    green: "bg-green-50 dark:bg-green-950 text-green-600 dark:text-green-400",
    amber: "bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400",
  };
  return (
    <Card className="flex items-center gap-4">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${colors[color]}`}>
        <Icon size={22} />
      </div>
      <div>
        <div className="text-2xl font-bold text-slate-900 dark:text-white">{value}</div>
        <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
        <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{sub}</div>
      </div>
    </Card>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}
