"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { GraduationCap, Mail, Lock, User } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { Button, Input } from "@/components/ui";
import toast from "react-hot-toast";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuthStore();
  const [form, setForm] = useState({ email: "", username: "", first_name: "", last_name: "", password: "", password2: "" });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!form.email) errs.email = "Email is required";
    if (!form.username) errs.username = "Username is required";
    if (!form.password) errs.password = "Password is required";
    if (form.password.length < 8) errs.password = "Min 8 characters";
    if (form.password !== form.password2) errs.password2 = "Passwords do not match";
    return errs;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setLoading(true);
    try {
      await register(form);
      toast.success("Account created! Welcome to AI Teacher 🎓");
      router.push("/dashboard");
    } catch (e: any) {
      const data = e.response?.data;
      if (data && typeof data === "object") {
        const fieldErrors: Record<string, string> = {};
        Object.entries(data).forEach(([k, v]) => {
          fieldErrors[k] = Array.isArray(v) ? v[0] : String(v);
        });
        setErrors(fieldErrors);
      } else {
        toast.error("Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-slate-100 dark:from-surface-950 dark:to-surface-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary-600 mb-4 shadow-lg">
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Create your account</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">Start learning smarter with AI</p>
        </div>

        <div className="bg-white dark:bg-surface-800 rounded-2xl shadow-xl p-8 border border-slate-200 dark:border-slate-700">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Input label="First name" placeholder="Alex" value={form.first_name} onChange={set("first_name")} />
              <Input label="Last name" placeholder="Smith" value={form.last_name} onChange={set("last_name")} />
            </div>
            <Input label="Email" type="email" placeholder="you@example.com" value={form.email} onChange={set("email")} error={errors.email} icon={<Mail size={16} />} />
            <Input label="Username" placeholder="alexsmith" value={form.username} onChange={set("username")} error={errors.username} icon={<User size={16} />} />
            <Input label="Password" type="password" placeholder="Min 8 characters" value={form.password} onChange={set("password")} error={errors.password} icon={<Lock size={16} />} />
            <Input label="Confirm password" type="password" placeholder="Repeat password" value={form.password2} onChange={set("password2")} error={errors.password2} icon={<Lock size={16} />} />
            <Button type="submit" loading={loading} className="w-full mt-2" size="lg">
              Create Account
            </Button>
          </form>

          <p className="text-center text-sm text-slate-500 dark:text-slate-400 mt-6">
            Already have an account?{" "}
            <Link href="/auth/login" className="text-primary-600 hover:text-primary-700 dark:text-primary-400 font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
