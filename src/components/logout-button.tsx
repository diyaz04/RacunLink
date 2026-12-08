import { LogOut } from "lucide-react";
import { logout } from "@/app/login/actions";

export function LogoutButton({ compact = false }: { compact?: boolean }) {
  return (
    <form action={logout}>
      <button
        type="submit"
        className={`flex items-center gap-3 rounded-xl text-sm font-medium text-muted transition hover:bg-white/5 hover:text-red-300 ${
          compact ? "p-2" : "w-full px-3 py-2.5"
        }`}
        aria-label="Keluar"
      >
        <LogOut className="size-5" aria-hidden />
        {!compact && "Keluar"}
      </button>
    </form>
  );
}
