import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <nav className="bg-indigo-700 text-white shadow-md">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/dashboard" className="text-xl font-bold tracking-tight">
          ShiftSync
        </Link>
        {user && (
          <div className="flex items-center gap-6 text-sm">
            <span className="opacity-75">
              {user.name} · <span className="capitalize">{user.role}</span> · {user.location}
            </span>
            <Link to="/dashboard" className="hover:underline">Dashboard</Link>
            {user.role === "worker" && (
              <>
                <Link to="/open-shifts" className="hover:underline">Open Shifts</Link>
                <Link to="/my-shifts" className="hover:underline">My Shifts</Link>
              </>
            )}
            {user.role === "manager" && (
              <>
                <Link to="/all-shifts" className="hover:underline">All Shifts</Link>
                <Link to="/approvals" className="hover:underline">Approvals</Link>
              </>
            )}
            <button onClick={handleLogout} className="hover:underline opacity-75 hover:opacity-100">
              Log out
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
