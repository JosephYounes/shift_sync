import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getMyShifts, getMySwaps, getPendingSwaps, getAllShifts } from "../api";

function StatusBadge({ status }) {
  const colors = {
    open: "bg-blue-100 text-blue-700",
    covered: "bg-green-100 text-green-700",
    cancelled: "bg-gray-100 text-gray-500",
    pending: "bg-yellow-100 text-yellow-700",
    approved: "bg-green-100 text-green-700",
    denied: "bg-red-100 text-red-700",
  };
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${colors[status] || "bg-gray-100"}`}>
      {status}
    </span>
  );
}

function ShiftCard({ shift }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
      <div className="flex items-center justify-between mb-1">
        <span className="font-medium text-gray-800">{shift.date}</span>
        <StatusBadge status={shift.status} />
      </div>
      <p className="text-sm text-gray-500">
        {shift.start_time} – {shift.end_time}
      </p>
      {shift.note && <p className="text-xs text-gray-400 mt-1 italic">{shift.note}</p>}
      {shift.owner && (
        <p className="text-xs text-gray-400 mt-1">Posted by {shift.owner.name}</p>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({ shifts: [], swaps: [], pending: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        if (user.role === "worker") {
          const [shiftsRes, swapsRes] = await Promise.all([getMyShifts(), getMySwaps()]);
          setData({ shifts: shiftsRes.data.shifts, swaps: swapsRes.data.swap_requests });
        } else {
          const [shiftsRes, pendingRes] = await Promise.all([getAllShifts(), getPendingSwaps()]);
          setData({
            shifts: shiftsRes.data.shifts,
            swaps: pendingRes.data.swap_requests,
            pending: pendingRes.data.swap_requests.length,
          });
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user]);

  if (loading) return <div className="p-8 text-gray-400">Loading…</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">
        Welcome back, {user.name.split(" ")[0]}
      </h1>
      <p className="text-gray-500 text-sm mb-8">{user.location} · {user.role}</p>

      {user.role === "worker" ? (
        <WorkerDashboard shifts={data.shifts} swaps={data.swaps} />
      ) : (
        <ManagerDashboard shifts={data.shifts} pending={data.pending} swaps={data.swaps} />
      )}
    </div>
  );
}

function WorkerDashboard({ shifts, swaps }) {
  const openShifts = shifts.filter((s) => s.status === "open");
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-700">My Open Shifts</h2>
          <Link to="/my-shifts" className="text-xs text-indigo-600 hover:underline">View all</Link>
        </div>
        {openShifts.length === 0 ? (
          <p className="text-sm text-gray-400">No open shifts.</p>
        ) : (
          <div className="space-y-3">
            {openShifts.slice(0, 3).map((s) => <ShiftCard key={s.id} shift={s} />)}
          </div>
        )}
        <Link
          to="/my-shifts"
          className="mt-4 inline-block text-sm bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition"
        >
          + Post a shift
        </Link>
      </section>

      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-700">My Coverage Requests</h2>
          <Link to="/open-shifts" className="text-xs text-indigo-600 hover:underline">Browse open shifts</Link>
        </div>
        {swaps.length === 0 ? (
          <p className="text-sm text-gray-400">You haven't volunteered for any shifts yet.</p>
        ) : (
          <div className="space-y-3">
            {swaps.slice(0, 4).map((swap) => (
              <div key={swap.id} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">{swap.shift?.date} · {swap.shift?.start_time}–{swap.shift?.end_time}</span>
                  <StatusBadge status={swap.status} />
                </div>
                {swap.manager_note && (
                  <p className="text-xs text-gray-400 mt-1 italic">"{swap.manager_note}"</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function ManagerDashboard({ shifts, pending, swaps }) {
  const stats = [
    { label: "Total shifts", value: shifts.length },
    { label: "Open", value: shifts.filter((s) => s.status === "open").length },
    { label: "Covered", value: shifts.filter((s) => s.status === "covered").length },
    { label: "Pending approval", value: pending },
  ];
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-4 text-center shadow-sm">
            <div className="text-3xl font-bold text-indigo-600">{s.value}</div>
            <div className="text-xs text-gray-500 mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      {pending > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex items-center justify-between">
          <p className="text-sm text-yellow-800 font-medium">
            {pending} swap request{pending > 1 ? "s" : ""} waiting for your approval
          </p>
          <Link
            to="/approvals"
            className="text-sm bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-1.5 rounded-lg transition"
          >
            Review now
          </Link>
        </div>
      )}

      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-700">Recent Shifts</h2>
          <Link to="/all-shifts" className="text-xs text-indigo-600 hover:underline">View all</Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {shifts.slice(0, 6).map((s) => <ShiftCard key={s.id} shift={s} />)}
        </div>
      </section>
    </div>
  );
}
