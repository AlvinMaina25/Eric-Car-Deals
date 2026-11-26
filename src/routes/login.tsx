import { useMutation } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { AuthLayout } from "@/components/layout/AuthLayout";
import { useAuth } from "@/hooks/useAuth";
import { brand, noIndexMeta } from "@/config/brand";
import { safeRedirectPath } from "@/lib/nav";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string | undefined } => ({
    redirect: safeRedirectPath(search["redirect"]),
  }),
  head: () => ({
    meta: [
      noIndexMeta,
      { title: `Sign in — ${brand.name}` },
      {
        name: "description",
        content: `Sign in to your ${brand.name} account to manage favorites, inquiries and reservations.`,
      },
    ],
  }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const router = useRouter();
  const { redirect } = Route.useSearch();
  const { signIn, user, isAdmin } = useAuth();
  const [form, setForm] = useState({ email: "", password: "", remember: true });

  // Already signed in as admin (e.g. opened /login from a bookmark): skip the form.
  useEffect(() => {
    if (user && isAdmin) router.history.replace(redirect ?? "/admin");
  }, [user, isAdmin, redirect, router]);

  const mutation = useMutation({
    mutationFn: () => signIn(form.email, form.password),
    onSuccess: ({ isAdmin: admin }) => {
      toast.success("Welcome back", {
        description: admin
          ? "Opening your admin dashboard."
          : `You're signed in to your ${brand.name} account.`,
      });
      // Go back to where they were headed; otherwise admins land on the
      // admin dashboard and everyone else on their account.
      if (redirect) router.history.push(redirect);
      else navigate({ to: admin ? "/admin" : "/account" });
    },
    onError: (error: Error) => {
      toast.error("Sign in failed", { description: error.message });
    },
  });

  // Opened from "Staff login" or an admin link: show a staff-specific screen.
  const isStaff = redirect?.toLowerCase().startsWith("/admin") ?? false;

  return (
    <AuthLayout
      title={isStaff ? `${brand.name} staff sign in` : `Sign in to ${brand.name}`}
      lead={
        isStaff
          ? "Sign in to manage vehicles, inquiries, reservations and payments."
          : "Access your favorites, inquiries and reservations in one place."
      }
      footer={
        isStaff ? (
          <>
            Not staff?{" "}
            <Link to="/login" className="font-medium text-accent hover:underline">
              Customer sign in
            </Link>
          </>
        ) : (
          <div className="space-y-2">
            <p>
              New to {brand.name}?{" "}
              <Link to="/signup" className="font-medium text-accent hover:underline">
                Create an account
              </Link>
            </p>
            <p>
              Staff?{" "}
              <Link
                to="/login"
                search={{ redirect: "/admin" }}
                className="font-medium text-accent hover:underline"
              >
                Admin sign in
              </Link>
            </p>
          </div>
        )
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
      >
        <div>
          <label className="label-xs mb-1.5" htmlFor="login-email">
            Email
          </label>
          <input
            required
            type="email"
            id="login-email"
            autoComplete="email"
            className="field"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="label-xs mb-1.5" htmlFor="login-password">
              Password
            </label>
            <Link to="/forgot-password" className="text-xs text-accent hover:underline">
              Forgot password?
            </Link>
          </div>
          <input
            required
            type="password"
            id="login-password"
            autoComplete="current-password"
            className="field"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-mist">
          <input
            type="checkbox"
            checked={form.remember}
            onChange={(e) => setForm({ ...form, remember: e.target.checked })}
            className="size-4 rounded border-border accent-accent"
          />
          Keep me signed in
        </label>

        <button type="submit" disabled={mutation.isPending} className="btn-accent w-full">
          {mutation.isPending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </AuthLayout>
  );
}
