"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState, useTransition } from "react";

const EASE = [0.22, 1, 0.36, 1];

export function viewedBulkActions(tab, ids, markSeenMany, markUnseenMany) {
  return [
    {
      id: "viewed",
      label: "Mark as viewed",
      keepSelection: true,
      onConfirm: () => {
        markSeenMany?.(tab, ids);
        return { ok: true };
      },
    },
    {
      id: "unview",
      label: "Unview",
      keepSelection: true,
      onConfirm: () => {
        markUnseenMany?.(tab, ids);
        return { ok: true };
      },
    },
  ];
}

export default function AdminBulkBar({ count, actions = [], onDone }) {
  const [pending, startTransition] = useTransition();
  const [confirm, setConfirm] = useState(null);
  const [error, setError] = useState("");
  const visible = count > 0;

  useEffect(() => {
    if (!visible) setConfirm(null);
  }, [visible]);

  useEffect(() => {
    if (!confirm) return undefined;
    function onKeyDown(event) {
      if (event.key === "Escape") setConfirm(null);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [confirm]);

  function run(action) {
    setError("");
    startTransition(async () => {
      const result = await action.onConfirm();
      if (result?.error) {
        setError(result.error);
        return;
      }
      setConfirm(null);
      if (!action.keepSelection) onDone?.();
    });
  }

  function onAction(action) {
    if (action.confirmTitle) {
      setError("");
      setConfirm(action);
      return;
    }
    run(action);
  }

  return (
    <>
      <AnimatePresence initial={false}>
        {visible ? (
          <motion.div
            key="bulk-bar"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: EASE }}
            className="overflow-hidden"
          >
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-stone-600">
                {count} selected
              </span>
              {actions.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  disabled={pending || action.disabled}
                  onClick={() => onAction(action)}
                  className={`cursor-pointer rounded-xl border px-3 py-1.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    action.tone === "danger"
                      ? "border-red-200 bg-white text-red-800 hover:bg-red-50"
                      : "border-stone-200 bg-white text-stone-800 hover:bg-stone-50"
                  }`}
                >
                  {pending && confirm?.id === action.id
                    ? action.pendingLabel || "Working…"
                    : action.label}
                </button>
              ))}
              {error && !confirm ? (
                <p className="text-sm font-medium text-red-700" role="alert">
                  {error}
                </p>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
      {confirm ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-900/40 px-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-bulk-title"
          onClick={() => setConfirm(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl shadow-stone-900/10"
            onClick={(event) => event.stopPropagation()}
          >
            <h2
              id="admin-bulk-title"
              className="text-lg font-semibold text-stone-900"
            >
              {confirm.confirmTitle}
            </h2>
            {confirm.confirmBody ? (
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                {confirm.confirmBody}
              </p>
            ) : null}
            {error ? (
              <p className="mt-3 text-sm font-medium text-red-700" role="alert">
                {error}
              </p>
            ) : null}
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => setConfirm(null)}
                className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => run(confirm)}
                className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60 ${
                  confirm.tone === "danger"
                    ? "bg-red-700 hover:bg-red-800"
                    : "bg-[#0f4c45] hover:bg-[#0c3d38]"
                }`}
              >
                {pending
                  ? confirm.pendingLabel || "Working…"
                  : confirm.confirmLabel || confirm.label}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
