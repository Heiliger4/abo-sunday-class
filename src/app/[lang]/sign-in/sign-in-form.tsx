"use client";
import { Loader2, LogIn } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { authClient } from "@/lib/auth-client";

type Labels = {
  username: string;
  usernamePlaceholder: string;
  password: string;
  passwordPlaceholder: string;
  show: string;
  hide: string;
  submit: string;
  submitting: string;
  forgot: string;
  forgotHelp: string;
  invalid: string;
  tooMany: string;
  deactivated: string;
  failed: string;
  required: string;
};

export function SignInForm({ labels, portalHref }: { labels: Labels; portalHref: string }) {
  const search = useSearchParams();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const username = String(fd.get("username") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    if (!username || !password) {
      setError(labels.required);
      return;
    }
    setPending(true);
    setError(null);
    const { error: err } = await authClient.signIn
      .username({ username, password })
      .catch(() => ({ error: { status: 0, code: undefined } })); // no connection
    if (err) {
      setPending(false);
      if (err.status === 429) setError(labels.tooMany);
      else if (err.code === "BANNED_USER" || err.status === 403) setError(labels.deactivated);
      else if (err.status === 400 || err.status === 401 || err.status === 422) setError(labels.invalid);
      else setError(labels.failed);
      return;
    }
    const next = search.get("next");
    const safe = next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : portalHref;
    // A full page load: the router may still remember the signed-out redirect from
    // /portal back to this page, which would leave the visitor stuck here.
    window.location.replace(safe);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="space-y-2">
        <Label htmlFor="username">{labels.username}</Label>
        <Input
          id="username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          placeholder={labels.usernamePlaceholder}
          className="h-12 rounded-xl bg-background/60 px-4 text-base"
          aria-invalid={Boolean(error)}
        />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">{labels.password}</Label>
          <button
            type="button"
            className="text-xs font-medium text-primary hover:underline dark:text-gold"
            onClick={() => setShowHelp((v) => !v)}
            aria-expanded={showHelp}
          >
            {labels.forgot}
          </button>
        </div>
        <PasswordInput
          id="password"
          name="password"
          labels={labels}
          autoComplete="current-password"
          required
          placeholder={labels.passwordPlaceholder}
          className="h-12 rounded-xl bg-background/60 px-4 text-base"
          aria-invalid={Boolean(error)}
        />
        {showHelp ? (
          <p className="animate-in fade-in slide-in-from-top-1 rounded-lg bg-muted p-3 text-sm text-muted-foreground">
            {labels.forgotHelp}
          </p>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="animate-in fade-in shake rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="group relative flex h-12 w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-primary font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-all hover:-translate-y-0.5 hover:shadow-primary/40 disabled:translate-y-0 disabled:opacity-70"
      >
        <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
        {pending ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
        {pending ? labels.submitting : labels.submit}
      </button>
    </form>
  );
}
