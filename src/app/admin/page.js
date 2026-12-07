import { Suspense } from "react";
import { redirect } from "next/navigation";
import { parseLeadFilters } from "@/app/admin/lead-utils";
import AdminPanel from "@/app/admin/AdminPanel";
import AdminDashboardShell from "@/components/admin/AdminDashboardShell";
import AdminPanelFallback from "@/components/admin/AdminPanelFallback";
import { isAdminUser } from "@/lib/isAdminUser";
import { createAuthClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminPage({ searchParams }) {
  const supabase = await createAuthClient();
  const {
    data: { user },
  } = supabase
    ? await supabase.auth.getUser()
    : { data: { user: null } };

  if (!user || !isAdminUser(user)) {
    redirect("/admin/login");
  }

  const filters = parseLeadFilters(await searchParams);
  const panelKey = [
    filters.tab,
    filters.sort,
    filters.q,
    filters.category,
  ].join("|");

  return (
    <AdminDashboardShell userEmail={user.email || ""} filters={filters}>
      <Suspense key={panelKey} fallback={<AdminPanelFallback />}>
        <AdminPanel filters={filters} />
      </Suspense>
    </AdminDashboardShell>
  );
}
