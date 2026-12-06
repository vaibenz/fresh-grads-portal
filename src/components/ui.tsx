import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({ title, intro, crumbs }: { title: string; intro?: ReactNode; crumbs?: { href: string; label: string }[] }) {
  return (
    <div className="border-b border-line bg-white">
      <div className="container-gl py-8">
        {crumbs && (
          <nav aria-label="Breadcrumb" className="mb-3 text-sm">
            <ol className="flex flex-wrap gap-1 text-ink-soft">
              {crumbs.map((c) => (
                <li key={c.href} className="after:ml-1 after:content-['/'] last:after:content-none">
                  <Link href={c.href}>{c.label}</Link>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1>{title}</h1>
        {intro && <p className="mt-2 max-w-3xl text-lg text-ink-soft">{intro}</p>}
      </div>
    </div>
  );
}

const tone = {
  error: "border-accent bg-accent-light",
  ok: "border-ok bg-ok-light",
  info: "border-brand bg-brand-light",
  warn: "border-warn bg-warn-light",
};

export function Alert({ kind, title, children }: { kind: keyof typeof tone; title?: string; children: ReactNode }) {
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`rounded-md border-l-4 p-4 ${tone[kind]}`}>
      {title && <p className="font-semibold">{title}</p>}
      <div>{children}</div>
    </div>
  );
}

/** Shows ?error= / ?ok= messages that server actions pass back after redirecting. */
export function Flash({ sp }: { sp: { error?: string; ok?: string } }) {
  if (!sp.error && !sp.ok) return null;
  return (
    <div className="mb-6">
      {sp.error && <Alert kind="error" title="Something needs your attention">{sp.error}</Alert>}
      {sp.ok && <Alert kind="ok">{sp.ok}</Alert>}
    </div>
  );
}

export function Field({
  label,
  name,
  hint,
  type = "text",
  required,
  defaultValue,
  rows,
  min,
  max,
  step,
  placeholder,
  autoComplete,
}: {
  label: string;
  name: string;
  hint?: string;
  type?: string;
  required?: boolean;
  defaultValue?: string | number | null;
  rows?: number;
  min?: number;
  max?: number;
  step?: number | string;
  placeholder?: string;
  autoComplete?: string;
}) {
  const hintId = hint ? `${name}-hint` : undefined;
  return (
    <div className="mb-5">
      <label htmlFor={name} className="label">
        {label} {!required && <span className="font-normal text-ink-soft">(optional)</span>}
      </label>
      {hint && (
        <span id={hintId} className="hint">
          {hint}
        </span>
      )}
      {rows ? (
        <textarea id={name} name={name} rows={rows} required={required} defaultValue={defaultValue ?? undefined} aria-describedby={hintId} placeholder={placeholder} className="input" />
      ) : (
        <input
          id={name}
          name={name}
          type={type}
          required={required}
          defaultValue={defaultValue ?? undefined}
          aria-describedby={hintId}
          min={min}
          max={max}
          step={step}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="input"
        />
      )}
    </div>
  );
}

export function TokenCost({ n }: { n: number }) {
  return <span className="badge bg-brand-light text-brand-dark">{n} tokens</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    approved: "bg-ok-light text-ok",
    confirmed: "bg-ok-light text-ok",
    completed: "bg-ok-light text-ok",
    done: "bg-ok-light text-ok",
    rejected: "bg-accent-light text-accent",
    cancelled: "bg-accent-light text-accent",
    failed: "bg-accent-light text-accent",
    withdrawn: "bg-canvas text-ink-soft",
  };
  return <span className={`badge ${map[status] ?? "bg-warn-light text-warn"}`}>{status.replace("_", " ")}</span>;
}

export function fmtDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-SG", { timeZone: "Asia/Singapore", dateStyle: "medium", timeStyle: "short" }).format(new Date(iso.includes("T") ? iso : iso.replace(" ", "T") + "Z"));
}
export function fmtSgd(n: number) {
  return new Intl.NumberFormat("en-SG", { style: "currency", currency: "SGD", maximumFractionDigits: 0 }).format(n);
}

/** Server actions read the next page from here and redirect with a message. */
export function q(path: string, msg: { error?: string; ok?: string }) {
  const p = new URLSearchParams();
  if (msg.error) p.set("error", msg.error);
  if (msg.ok) p.set("ok", msg.ok);
  return `${path}?${p.toString()}`;
}
