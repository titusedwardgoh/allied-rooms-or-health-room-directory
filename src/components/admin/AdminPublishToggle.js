"use client";

import { useEffect, useState, useTransition } from "react";
import { toggleRoomPublished } from "@/app/admin/actions";

export default function AdminPublishToggle({
  roomId,
  isPublished,
  roomTitle = "this listing",
}) {
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!confirmOpen) return undefined;
    function onKeyDown(event) {
      if (event.key === "Escape") setConfirmOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [confirmOpen]);

  function runToggle() {
    startTransition(async () => {
      await toggleRoomPublished(roomId);
      setConfirmOpen(false);
    });
  }

  if (!isPublished) {
    return (
      <button
        type="button"
        disabled={pending}
        onClick={runToggle}
        className="cursor-pointer text-sm font-semibold text-[#0f4c45] underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "Saving…" : "Publish"}
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        disabled={pending}
        onClick={() => setConfirmOpen(true)}
        className="cursor-pointer text-sm font-semibold text-[#0f4c45] underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "Saving…" : "Unpublish"}
      </button>
      {confirmOpen ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-900/40 px-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="unpublish-title"
          onClick={() => setConfirmOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl shadow-stone-900/10"
            onClick={(event) => event.stopPropagation()}
          >
            <h2
              id="unpublish-title"
              className="text-lg font-semibold text-stone-900"
            >
              Unpublish this listing?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">
              <span className="font-medium text-stone-800">{roomTitle}</span>{" "}
              will be removed from the public directory. Practitioners will no
              longer be able to find or inquire about it.
            </p>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={pending}
                onClick={() => setConfirmOpen(false)}
                className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={runToggle}
                className="rounded-xl bg-red-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60"
              >
                {pending ? "Unpublishing…" : "Unpublish"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
