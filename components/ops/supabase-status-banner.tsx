type SourceStatus = "idle" | "loading" | "ready" | "fallback";

type SupabaseStatusBannerProps = {
  label: string;
  status: SourceStatus;
  error: string | null;
};

export function SupabaseStatusBanner({ label, status, error }: SupabaseStatusBannerProps) {
  const message =
    status === "loading"
      ? `Loading ${label} from Supabase…`
      : status === "ready"
        ? `${label} loaded from Supabase`
        : error ?? `Using local ${label} demo data`;

  const className =
    status === "ready"
      ? "text-teal-700"
      : status === "loading"
        ? "text-slate-500"
        : "text-amber-700";

  return <p className={`text-xs ${className}`}>{message}</p>;
}
