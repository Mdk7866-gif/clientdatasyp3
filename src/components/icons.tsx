export function Icon({ name, className = "h-5 w-5" }: { name: "edit" | "delete" | "folders" | "logout" | "call" | "pending" | "working" | "success" | "fail" | "close"; className?: string }) {
  const common = { className, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (name === "edit") return <svg {...common}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /></svg>;
  if (name === "delete") return <svg {...common}><path d="M4 7h16" /><path d="M9 7V5h6v2" /><path d="M8 7l1 13h6l1-13" /></svg>;
  if (name === "folders") return <svg {...common}><path d="M3 7h6l2 2h10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" /></svg>;
  if (name === "logout") return <svg {...common}><path d="M10 7V5a2 2 0 0 1 2-2h7v18h-7a2 2 0 0 1-2-2v-2" /><path d="M4 12h11" /><path d="M12 8l4 4-4 4" /></svg>;
  if (name === "call") return <svg {...common}><path d="M7 3h3l1 4-2 1a12 12 0 0 0 6 6l1-2 4 1v3a2 2 0 0 1-2 2A16 16 0 0 1 5 5a2 2 0 0 1 2-2Z" /></svg>;
  if (name === "pending") return <svg {...common}><circle cx="12" cy="12" r="8" /><path d="M12 8v5l3 2" /></svg>;
  if (name === "working") return <svg {...common}><path d="M4 8h16v11H4Z" /><path d="M9 8V6h6v2" /></svg>;
  if (name === "success") return <svg {...common}><circle cx="12" cy="12" r="8" /><path d="m8.5 12.5 2.5 2.5 4.5-5" /></svg>;
  if (name === "fail") return <svg {...common}><circle cx="12" cy="12" r="8" /><path d="m9 9 6 6M15 9l-6 6" /></svg>;
  return <svg {...common}><path d="M6 6l12 12M18 6 6 18" /></svg>;
}
