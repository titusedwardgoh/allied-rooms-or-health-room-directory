"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { updateInquiryFollowup } from "@/app/admin/actions";

export default function AdminInquiryStatus({
  inquiryId,
  emailSent = false,
  responded: initialResponded = false,
}) {
  const router = useRouter();
  const [responded, setResponded] = useState(Boolean(initialResponded));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onToggle(next) {
    if (pending || next === responded) return;
    setError("");
    setResponded(next);
    setPending(true);
    const result = await updateInquiryFollowup({
      id: inquiryId,
      responded: next,
    });
    setPending(false);
    if (result?.error) {
      setResponded(!next);
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-6 flex flex-wrap items-start gap-8">
      <fieldset>
        <legend className="text-sm font-medium text-stone-700">Email sent</legend>
        <div className="mt-2">
          <span
            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              emailSent
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            {emailSent ? "Yes" : "No"}
          </span>
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-medium text-stone-700">Responded</legend>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => onToggle(false)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
              responded
                ? "border-stone-200 bg-stone-50 text-stone-700 hover:bg-white"
                : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            No
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => onToggle(true)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
              responded
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-stone-200 bg-stone-50 text-stone-700 hover:bg-white"
            }`}
          >
            Yes
          </button>
        </div>
      </fieldset>
      {error ? (
        <p className="w-full text-sm font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
