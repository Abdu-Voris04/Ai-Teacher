"use client";
import { useState, useEffect } from "react";
import { User, Lock, CreditCard, Save, Eye, EyeOff } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { authAPI } from "@/lib/api";
import { Button, Input, Card, Badge } from "@/components/ui";
import toast from "react-hot-toast";

export default function SettingsPage() {
  const { user, loadProfile, updateUser } = useAuthStore();
  const [tab, setTab] = useState<"profile" | "password" | "plan">("profile");

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Settings</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">Manage your account</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 dark:bg-surface-800 p-1 rounded-lg w-fit">
        {(["profile", "password", "plan"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-md text-sm font-medium capitalize transition-all ${
              tab === t
                ? "bg-white dark:bg-surface-700 text-slate-900 dark:text-white shadow-sm"
                : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}>
            {t}
          </button>
        ))}
      </div>

      {tab === "profile" && <ProfileTab />}
      {tab === "password" && <PasswordTab />}
      {tab === "plan" && <PlanTab />}
    </div>
  );
}

// ── Profile Tab ───────────────────────────────────────────────────────────────
function ProfileTab() {
  const { user, loadProfile, updateUser } = useAuthStore();
  const [form, setForm] = useState({
    first_name: user?.first_name ?? "",
    last_name: user?.last_name ?? "",
    username: user?.username ?? "",
    bio: "",
    timezone: "UTC",
  });
  const [loading, setLoading] = useState(false);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSave = async () => {
    setLoading(true);
    try {
      const { data } = await authAPI.updateProfile(form);
      updateUser(data);
      toast.success("Profile updated.");
    } catch {
      toast.error("Failed to update profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="space-y-5">
      <div className="flex items-center gap-4 pb-4 border-b border-slate-100 dark:border-slate-700">
        <div className="w-16 h-16 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center text-2xl font-bold text-primary-700 dark:text-primary-300">
          {user?.first_name?.[0] ?? user?.email?.[0]?.toUpperCase() ?? "U"}
        </div>
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">{user?.first_name} {user?.last_name}</p>
          <p className="text-sm text-slate-500">{user?.email}</p>
          <Badge color={user?.plan === "pro" ? "amber" : "slate"} className="mt-1">
            {(user?.plan ?? "free").toUpperCase()} PLAN
          </Badge>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <Input label="First Name" value={form.first_name} onChange={set("first_name")} placeholder="Alex" />
        <Input label="Last Name" value={form.last_name} onChange={set("last_name")} placeholder="Smith" />
      </div>
      <Input label="Username" value={form.username} onChange={set("username")} placeholder="alexsmith" />

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Bio</label>
        <textarea className="input" rows={3} placeholder="Tell us about yourself…"
          value={form.bio} onChange={set("bio")} />
      </div>

      <Button loading={loading} icon={<Save size={15} />} onClick={handleSave}>Save Changes</Button>
    </Card>
  );
}

// ── Password Tab ──────────────────────────────────────────────────────────────
function PasswordTab() {
  const [form, setForm] = useState({ old_password: "", new_password: "", confirm: "" });
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.new_password !== form.confirm) { toast.error("New passwords do not match."); return; }
    if (form.new_password.length < 8) { toast.error("Password must be at least 8 characters."); return; }
    setLoading(true);
    try {
      await authAPI.changePassword({ old_password: form.old_password, new_password: form.new_password });
      toast.success("Password changed successfully.");
      setForm({ old_password: "", new_password: "", confirm: "" });
    } catch (e: any) {
      toast.error(e.response?.data?.error || "Failed to change password.");
    } finally {
      setLoading(false);
    }
  };

  const ToggleIcon = show ? EyeOff : Eye;

  return (
    <Card>
      <form onSubmit={handleSubmit} className="space-y-5">
        <Input label="Current Password" type={show ? "text" : "password"} value={form.old_password}
          onChange={set("old_password")} icon={<Lock size={16} />} placeholder="Your current password" />
        <Input label="New Password" type={show ? "text" : "password"} value={form.new_password}
          onChange={set("new_password")} icon={<Lock size={16} />} placeholder="Min 8 characters" />
        <Input label="Confirm New Password" type={show ? "text" : "password"} value={form.confirm}
          onChange={set("confirm")} icon={<Lock size={16} />} placeholder="Repeat new password" />
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setShow((s) => !s)} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-primary-600 transition-colors">
            <ToggleIcon size={13} /> {show ? "Hide" : "Show"} passwords
          </button>
        </div>
        <Button type="submit" loading={loading} icon={<Lock size={15} />}>Change Password</Button>
      </form>
    </Card>
  );
}

// ── Plan Tab ──────────────────────────────────────────────────────────────────
function PlanTab() {
  const { user } = useAuthStore();
  const isPro = user?.plan === "pro";

  const features = {
    free: ["3 document uploads per month", "5 AI chat messages per day", "10 quiz generations", "Basic analytics"],
    pro: ["Unlimited document uploads", "Unlimited AI chat", "Unlimited quiz generation", "Advanced analytics", "Priority support"],
  };

  return (
    <div className="space-y-4">
      <Card className={`border-2 ${isPro ? "border-amber-400" : "border-slate-200 dark:border-slate-700"}`}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-lg text-slate-900 dark:text-white">{isPro ? "Pro Plan" : "Free Plan"}</h3>
            <p className="text-sm text-slate-500">{isPro ? "Full access to all features" : "Limited access"}</p>
          </div>
          <Badge color={isPro ? "amber" : "slate"} className="text-sm px-3 py-1">
            {isPro ? "ACTIVE" : "FREE"}
          </Badge>
        </div>
        <ul className="space-y-2">
          {features[isPro ? "pro" : "free"].map((f) => (
            <li key={f} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
              <span className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 text-xs ${isPro ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-500"}`}>✓</span>
              {f}
            </li>
          ))}
        </ul>
      </Card>

      {!isPro && (
        <Card className="border-2 border-primary-200 dark:border-primary-800 bg-primary-50 dark:bg-primary-950">
          <h3 className="font-bold text-lg text-primary-900 dark:text-primary-100 mb-1">Upgrade to Pro</h3>
          <p className="text-sm text-primary-700 dark:text-primary-300 mb-4">Unlock unlimited uploads, chats, and advanced analytics.</p>
          <ul className="space-y-2 mb-5">
            {features.pro.map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm text-primary-700 dark:text-primary-300">
                <span className="w-4 h-4 rounded-full bg-primary-200 dark:bg-primary-800 flex items-center justify-center text-xs text-primary-700 dark:text-primary-300">✓</span>
                {f}
              </li>
            ))}
          </ul>
          <Button size="lg" className="w-full bg-primary-600 hover:bg-primary-700">
            Upgrade to Pro — Contact Us
          </Button>
        </Card>
      )}
    </div>
  );
}
