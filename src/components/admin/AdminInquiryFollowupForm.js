"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteInquiries, sendInquiryFollowupEmail } from "@/app/admin/actions";
import AdminInquirySendPreview from "@/components/admin/AdminInquirySendPreview";
import AdminInquiryStatus from "@/components/admin/AdminInquiryStatus";

export default function AdminInquiryFollowupForm({
  inquiry,
  clinicName,
  suburb,
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmSend, setConfirmSend] = useState(false);
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState("");

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-stone-900">Follow-up email</h2>
      <p className="mt-1 text-sm text-stone-500">
        Ask the clinician if the clinic replied, and collect any feedback.
      </p>

      <AdminInquiryStatus
        inquiryId={inquiry.id}
        emailSent={Boolean(inquiry.email_sent)}
        responded={Boolean(inquiry.responded)}
      />

      {error && !confirmSend ? (
        <p className="mt-4 text-sm font-medium text-red-700" role="alert">
          {error}
        </p>
      ) : null}
      {sentTo ? (
        <p className="mt-4 text-sm font-medium text-emerald-800">
          Email sent to {sentTo}.
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={pending || sending || !inquiry.sender_email}
          onClick={() => {
            setError("");
            setConfirmDelete(false);
            setConfirmSend(true);
          }}
          className="rounded-xl bg-[#0f4c45] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0c3d38] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Send email
        </button>
        {confirmDelete ? (
          <button
            type="button"
            disabled={pending || sending}
            onClick={async () => {
              setError("");
              setPending(true);
              const result = await deleteInquiries([inquiry.id]);
              setPending(false);
              if (result?.error) {
                setError(result.error);
                setConfirmDelete(false);
                return;
              }
              router.push("/admin?tab=inquiries");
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

      <AdminInquirySendPreview
        open={confirmSend}
        senderName={inquiry.sender_name}
        email={inquiry.sender_email}
        clinicName={clinicName}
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
          const result = await sendInquiryFollowupEmail({ id: inquiry.id });
          setSending(false);
          if (result?.error) {
            setError(result.error);
            return;
          }
          setConfirmSend(false);
          setSentTo(result.to || inquiry.sender_email);
          router.refresh();
        }}
      />
    </div>
  );
}
