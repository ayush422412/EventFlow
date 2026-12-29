import { clearInspection } from "../../services/inspection";
import { LogOut } from "lucide-react";
import { useDispatch } from "react-redux";
import { toast } from "react-hot-toast";
import { api } from "../../services/api";
import { useLogoutMutation } from "../../features/auth/auth.api";
import { clearUser } from "../../features/auth/auth.slice";

export default function LogoutButton() {
  const dispatch = useDispatch();
  const [logout, { isLoading }] = useLogoutMutation();

  async function handleLogout() {
    try {
      await logout().unwrap();
      dispatch(api.util.resetApiState());
      clearInspection();
      dispatch(clearUser());
      toast.success("Logged out");
    } catch {
      toast.error("Could not log out. Please try again.");
    }
  }

  return (
    <button onClick={handleLogout} disabled={isLoading}
      className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60">
      <LogOut size={16} /> {isLoading ? "Logging out…" : "Log out"}
    </button>
  );
}
