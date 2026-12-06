"use client";

import { useEffect } from "react";
import { outreachLetter } from "@/emails/outreachCopy";
import { CONTACT_EMAIL } from "@/lib/contact";
import { SITE_URL } from "@/lib/site";

export default function AdminOutreachSendPreview({
  open,
  clinicName,
  email,
  suburb,
  sending,
  error,
  onClose,
  onSend,
}) {
  const letter = outreachLetter({
    clinicName,
    suburb,
    siteUrl: SITE_URL,
  });
  const linkLabel = letter.url.replace(/^https:\/\//, "");

  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(event) {
      if (event.key === "Escape" && !sending) onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [open, sending, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-900/40 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="outreach-preview-title"
      onClick={() => {
        if (!sending) onClose();
      }}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl shadow-stone-900/10"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="border-b border-stone-100 px-6 py-4">
          <h2
            id="outreach-preview-title"
            className="text-lg font-semibold text-stone-900"
          >
            Preview email
          </h2>
          <p className="mt-1 text-sm text-stone-500">
            This is what will be sent. Check it, then confirm.
          </p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
          <dl className="grid gap-2 text-sm">
            <div className="flex gap-3">
              <dt className="w-16 shrink-0 font-medium text-stone-500">To</dt>
              <dd className="min-w-0 break-all text-stone-800">{email}</dd>
            </div>
            {email.trim().toLowerCase() === CONTACT_EMAIL ? null : (
              <div className="flex gap-3">
                <dt className="w-16 shrink-0 font-medium text-stone-500">Bcc</dt>
                <dd className="min-w-0 break-all text-stone-800">
                  {CONTACT_EMAIL}
                </dd>
              </div>
            )}
            <div className="flex gap-3">
              <dt className="w-16 shrink-0 font-medium text-stone-500">Subject</dt>
              <dd className="text-stone-800">
                Quick question re: idle room days at {letter.name}
              </dd>
            </div>
          </dl>

          <div className="mt-4 rounded-xl border border-stone-200 bg-white p-5 text-[14px] leading-[1.5] text-stone-900">
            <p className="mb-4">Hi {letter.name},</p>
            {letter.paragraphs.map((paragraph) => (
              <p key={paragraph} className="mb-4">
                {paragraph}
              </p>
            ))}
            <p className="mb-4">
              <a
                href={letter.url}
                className="font-medium text-[#0f4c45] underline"
                target="_blank"
                rel="noreferrer"
              >
                {linkLabel}
              </a>
            </p>
            <p className="mb-3">{letter.screenshotCaption}</p>
            <img
              src="/emails/find-a-room.jpg"
              alt="AlliedRooms search preview"
              className="mb-4 w-full rounded-lg border border-stone-200"
            />
            {letter.afterImage.map((paragraph) => (
              <p key={paragraph} className="mb-4">
                {paragraph}
              </p>
            ))}
            <p>
              Regards,
              <br />
              <strong>Titus | Founder AlliedRooms</strong>
            </p>
          </div>

          {error ? (
            <p className="mt-4 text-sm font-medium text-red-700" role="alert">
              {error}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-stone-100 px-6 py-4">
          <button
            type="button"
            disabled={sending}
            onClick={onClose}
            className="rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={sending}
            onClick={onSend}
            className="rounded-xl bg-[#0f4c45] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0c3d38] disabled:opacity-60"
          >
            {sending ? "Sending…" : "Send email"}
          </button>
        </div>
      </div>
    </div>
  );
}
