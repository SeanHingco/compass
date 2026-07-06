"use client";

import Markdown from "react-markdown";

// Small shared pieces for gate components.

export function SubmitButton({
  onClick,
  disabled,
  loading,
  children,
}: {
  onClick: () => void;
  disabled: boolean;
  loading: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white
                 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-blue-700"
    >
      {loading ? "Thinking…" : children}
    </button>
  );
}

export function FeedbackList({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: "good" | "bad" | "neutral";
}) {
  if (!items.length) return null;
  const color =
    tone === "good"
      ? "text-green-700 dark:text-green-400"
      : tone === "bad"
        ? "text-red-700 dark:text-red-400"
        : "text-neutral-700 dark:text-neutral-300";
  return (
    <div>
      <p className={`text-xs font-semibold uppercase tracking-wide ${color}`}>
        {title}
      </p>
      <ul className="mt-1 list-disc list-inside space-y-1 text-sm">
        {items.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ul>
    </div>
  );
}

export function VerdictBadge({
  verdict,
  passed,
}: {
  verdict: string;
  passed: boolean;
}) {
  return (
    <span
      className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${
        passed
          ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
          : "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300"
      }`}
    >
      {verdict}
    </span>
  );
}

export function Prose({ children }: { children: string }) {
  return (
    <div className="prose-sm max-w-none text-sm leading-6 [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:list-inside [&_ol]:list-decimal [&_ol]:list-inside [&_code]:rounded [&_code]:bg-neutral-100 dark:[&_code]:bg-neutral-800 [&_code]:px-1 [&_p]:my-2 [&_li]:my-0.5">
      <Markdown>{children}</Markdown>
    </div>
  );
}

export async function postJSON<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}
