import AdminPanelFallback from "@/components/admin/AdminPanelFallback";

export default function AdminLoading() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center sm:min-h-[calc(100vh-4.8rem)]">
      <AdminPanelFallback />
    </div>
  );
}
