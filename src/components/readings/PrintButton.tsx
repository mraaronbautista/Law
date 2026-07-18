"use client";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="rounded-md border border-black/10 px-3 py-1.5 text-sm dark:border-white/15 print:hidden"
    >
      Print / save as PDF
    </button>
  );
}
