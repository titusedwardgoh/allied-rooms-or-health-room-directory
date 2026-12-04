"use client";

import { useTransition } from "react";
import { toggleRoomPublished } from "@/app/admin/actions";

export default function AdminPublishToggle({ roomId, isPublished }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => toggleRoomPublished(roomId))}
      className="cursor-pointer text-sm font-semibold text-[#0f4c45] underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
    >
      {pending ? "Saving…" : isPublished ? "Unpublish" : "Publish"}
    </button>
  );
}
