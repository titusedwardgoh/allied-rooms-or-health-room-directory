import Link from "next/link";
import { notFound } from "next/navigation";
import { formatLeadDate } from "@/app/admin/lead-utils";
import AdminOutreachEditForm from "@/components/admin/AdminOutreachEditForm";
import MarkAdminItemSeen from "@/components/admin/MarkAdminItemSeen";
import { requireAdmin } from "@/lib/adminAuth";
import { createSupabaseAdminClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Outreach",
  robots: { index: false, follow: false },
};

export default async function AdminOutreachDetailPage({ params }) {
  await requireAdmin();
  const { id } = await params;
  const admin = createSupabaseAdminClient();
  if (!admin) notFound();

  const { data: clinic, error } = await admin
    .from("clinic_outreach")
    .select(
      "id, clinic_name, email, suburb, responded, email_sent, notes, contacted_at, created_at, updated_at",
    )
    .eq("id", id)
    .maybeSingle();

  if (error) console.error("Admin outreach:", error.message);
  if (!clinic) notFound();

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <MarkAdminItemSeen tab="outreach" id={clinic.id} />
      <Link
        href="/admin?tab=outreach"
        className="text-sm font-semibold text-[#0f4c45] underline-offset-2 hover:underline"
      >
        ← Back to outreach
      </Link>

      <header className="mt-6 mb-6">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0f4c45]">
          Clinic outreach
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-stone-900">
          {clinic.clinic_name}
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          Contacted {formatLeadDate(clinic.contacted_at || clinic.created_at)}
        </p>
      </header>

      <AdminOutreachEditForm clinic={clinic} />
    </main>
  );
}
