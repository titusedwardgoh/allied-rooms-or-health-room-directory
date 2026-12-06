"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  deleteClinicOutreach,
  sendOutreachEmail,
  updateClinicOutreach,
} from "@/app/admin/actions";
import AdminOutreachSendPreview from "@/components/admin/AdminOutreachSendPreview";

const INPUT_CLASS =
  "mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50/50 px-3.5 py-2.5 text-sm font-medium text-stone-900 placeholder-stone-400 outline-none transition focus:border-teal-800 focus:bg-white focus:ring-2 focus:ring-teal-900/10";

export default function AdminOutreachEditForm({ clinic }) {
  const router = useRouter();
  const [clinicName, setClinicName] = useState(clinic.clinic_name || "");
  const [email, setEmail] = useState(clinic.email || "");
  const [suburb, setSuburb] = useState(clinic.suburb || "");
  const [responded, setResponded] = useState(Boolean(clinic.responded));
  const [emailSent, setEmailSent] = useState(Boolean(clinic.email_sent));
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmSend, setConfirmSend] = useState(false);
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState("");

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    setSaved(false);
    setPending(true);
    const result = await updateClinicOutreach({
      id: clinic.id,
      clinic_name: clinicName,
      email,
      suburb,
      responded: emailSent ? responded : false,
    });
    setPending(false);
    if (result?.error) {
      setError(result.error);
      return;
    }
    setSaved(true);
    router.refresh();
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
    >
      <label className="block text-sm font-medium text-stone-700">
        Clinic name
        <input
          type="text"
          value={clinicName}
          onChange={(event) => setClinicName(event.target.value)}
          className={INPUT_CLASS}
          required
        />
      </label>
      <label className="mt-4 block text-sm font-medium text-stone-700">
        Email
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={INPUT_CLASS}
          required
        />
      </label>
      <label className="mt-4 block text-sm font-medium text-stone-700">
        Suburb
        <input
          type="text"
          value={suburb}
          onChange={(event) => setSuburb(event.target.value)}
          className={INPUT_CLASS}
          required
        />
      </label>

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
        {emailSent ? (
          <fieldset>
            <legend className="text-sm font-medium text-stone-700">Responded</legend>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setResponded(false)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  responded
                    ? "border-stone-200 bg-stone-50 text-stone-700 hover:bg-white"
                    : "border-amber-200 bg-amber-50 text-amber-900"
                }`}
              >
                No
              </button>
              <button
                type="button"
                onClick={() => setResponded(true)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  responded
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-stone-200 bg-stone-50 text-stone-700 hover:bg-white"
                }`}
              >
                Yes
              </button>
            </div>
          </fieldset>
        ) : null}
      </div>

      {error && !confirmSend ? (
        <p className="mt-4 text-sm font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p className="mt-4 text-sm font-medium text-emerald-800">Saved.</p>
      ) : null}
      {sentTo ? (
        <p className="mt-4 text-sm font-medium text-emerald-800">
          Email sent to {sentTo}.
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={pending || sending}
          onClick={() => {
            setError("");
            setConfirmDelete(false);
            setConfirmSend(true);
          }}
          className="rounded-xl bg-[#0f4c45] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0c3d38] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Send email
        </button>
        <button
          type="submit"
          disabled={pending || sending}
          className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
        {confirmDelete ? (
          <button
            type="button"
            disabled={pending || sending}
            onClick={async () => {
              setError("");
              setPending(true);
              const result = await deleteClinicOutreach(clinic.id);
              setPending(false);
              if (result?.error) {
                setError(result.error);
                setConfirmDelete(false);
                return;
              }
              router.push("/admin?tab=outreach");
            }}
            className="rounded-xl bg-red-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Deleting…" : "Confirm delete"}
          </button>
        ) : (
          <button
            type="button"
            disabled={pending || sending}
            onClick={() => {
              setConfirmSend(false);
              setConfirmDelete(true);
            }}
            className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Delete
          </button>
        )}
      </div>

      <AdminOutreachSendPreview
        open={confirmSend}
        clinicName={clinicName}
        email={email}
        suburb={suburb}
        sending={sending}
        error={error}
        onClose={() => {
          if (!sending) {
            setConfirmSend(false);
            setError("");
          }
        }}
        onSend={async () => {
          setError("");
          setSentTo("");
          setSending(true);
          const result = await sendOutreachEmail({
            id: clinic.id,
            clinic_name: clinicName,
            email,
            suburb,
          });
          setSending(false);
          if (result?.error) {
            setError(result.error);
            return;
          }
          setConfirmSend(false);
          setEmailSent(true);
          setSentTo(result.to || clinic.email);
          router.refresh();
        }}
      />
    </form>
  );
}
