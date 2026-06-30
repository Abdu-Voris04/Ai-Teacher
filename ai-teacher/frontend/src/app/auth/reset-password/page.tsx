"use client";
import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { GraduationCap, Lock } from "lucide-react";
import { authAPI } from "@/lib/api";
import { Button, Input } from "@/components/ui";
import toast from "react-hot-toast";

function ResetForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== password2) { toast.error("Passwords do not match."); return; }
    if (password.length < 8) { toast.error("Password must be at least 8 characters."); return; }
    setLoading(true);
    try {
      await authAPI.resetPassword({ token, new_password: password });
      toast.success("Password reset! Please sign in.");
      router.push("/auth/login");
    } catch (e: any) {
      toast.error(e.response?.data?.error || "Reset failed. Link may be expired.");
    } finally {
      setLoading(false);
    }
  };

  if (!token) return (
    <div className="text-center py-4">
      <p className="text-red-500">Invalid reset link. <Link href="/auth/forgot-password" className="underline">Request a new one</Link>.</p>
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Input label="New password" type="password" placeholder="Min 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} icon={<Lock size={16} />} />
      <Input label="Confirm password" type="password" placeholder="Repeat password" value={password2} onChange={(e) => setPassword2(e.target.value)} icon={<Lock size={16} />} />
      <Button type="submit" loading={loading} className="w-full" size="lg">Set New Password</Button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-slate-100 dark:from-surface-950 dark:to-surface-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary-600 mb-4 shadow-lg">
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Set new password</h1>
        </div>
        <div className="bg-white dark:bg-surface-800 rounded-2xl shadow-xl p-8 border border-slate-200 dark:border-slate-700">
          <Suspense fallback={<div className="text-center py-4">Loading...</div>}>
            <ResetForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
