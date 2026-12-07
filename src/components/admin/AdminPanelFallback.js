import PulseDots from "@/components/PulseDots";

export default function AdminPanelFallback() {
  return (
    <div
      className="flex min-h-[22rem] items-center justify-center sm:min-h-[28rem]"
      role="status"
      aria-busy="true"
      aria-live="polite"
      aria-label="Loading"
    >
      <PulseDots />
    </div>
  );
}
