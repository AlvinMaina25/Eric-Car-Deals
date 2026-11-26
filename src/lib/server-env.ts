// Makes sure the server code can find the Supabase settings it needs.
//
// Server functions (reserving a car, payments) read SUPABASE_URL and
// SUPABASE_PUBLISHABLE_KEY from the server environment. When a project is run
// on a new machine or host those are often missing, even though the browser
// copies (VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY) are set. The URL
// and publishable key are public by design, so it is safe to reuse them.
//
// SUPABASE_SERVICE_ROLE_KEY is a real secret and is NEVER derived from
// anything: set it in the host's environment settings (see docs/ENVIRONMENT.md).

export function applyServerEnv(env?: unknown): void {
  if (typeof process === "undefined" || !process.env) return;
  const target = process.env;

  // Cloudflare-style bindings passed to fetch(request, env, ctx)
  if (env && typeof env === "object") {
    for (const [key, value] of Object.entries(env as Record<string, unknown>)) {
      if (typeof value === "string" && target[key] === undefined) target[key] = value;
    }
  }

  const url = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined;
  if (!target["SUPABASE_URL"] && url) target["SUPABASE_URL"] = url;
  if (!target["SUPABASE_PUBLISHABLE_KEY"] && key) target["SUPABASE_PUBLISHABLE_KEY"] = key;
}
