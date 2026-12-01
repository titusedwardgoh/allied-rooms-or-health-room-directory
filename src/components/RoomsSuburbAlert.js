"use client";

import { useState } from "react";
import { captureRoomAlert } from "@/app/locations/actions";

export default function RoomsSuburbAlert({ name, slug }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [emailed, setEmailed] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;

    setLoading(true);
    setErrorMsg("");

    const formData = new FormData(event.currentTarget);
    formData.set("suburb", slug);
    formData.set("cta", "all-rooms");

    const result = await captureRoomAlert(formData);
    setLoading(false);

    if (result?.ok) {
      setEmailed(Boolean(result.emailed));
      setSubmitted(true);
      return;
    }

    setErrorMsg(result?.error || "Could not save your request.");
  }

  return (
    <aside className="rooms-in rounded-2xl bg-[#0f4c45] p-8 text-center text-white sm:p-10">
      <h2 className="font-sans text-2xl font-black tracking-tight sm:text-3xl">
        No active sessional rooms in {name} today.
      </h2>
      <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
        Enter your email and we&apos;ll alert you the moment a host lists a
        space here.
      </p>

      {submitted ? (
        <div className="mx-auto mt-6 max-w-md rounded-xl bg-white/10 p-4">
          <p className="text-sm font-semibold">You&apos;re on the {name} list</p>
          <p className="mt-1 text-xs leading-relaxed text-white/75">
            {emailed ? (
              <>
                We&apos;ve sent a confirmation to <strong>{email}</strong>.
              </>
            ) : (
              <>
                We&apos;ll keep <strong>{email}</strong> on file for this suburb.
              </>
            )}
          </p>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mx-auto mt-6 flex max-w-md flex-col items-center gap-2 sm:flex-row"
        >
          <input
            type="text"
            name="company"
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
            aria-hidden="true"
          />
          <label htmlFor="rooms-suburb-alert-email" className="sr-only">
            Email address
          </label>
          <input
            id="rooms-suburb-alert-email"
            type="email"
            name="email"
            required
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (errorMsg) setErrorMsg("");
            }}
            placeholder="clinician@clinic.com.au"
            autoComplete="email"
            className="w-full rounded-full border border-white/20 bg-white px-4 py-2.5 text-sm text-stone-900 placeholder-stone-400 outline-none transition focus:ring-2 focus:ring-white/50"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full shrink-0 cursor-pointer rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0f4c45] shadow-sm transition hover:bg-stone-100 disabled:opacity-60 sm:w-auto"
          >
            {loading ? "Saving…" : "Alert me"}
          </button>
        </form>
      )}

      {errorMsg ? (
        <p className="mt-3 text-xs text-red-200">{errorMsg}</p>
      ) : null}
    </aside>
  );
}
