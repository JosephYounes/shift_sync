import { useEffect, useState } from "react";
import { getAllShifts } from "../api";

const STATUS_FILTERS = ["all", "open", "covered", "cancelled"];

function Badge({ status }) {
  const colors = {
    open: "bg-blue-100 text-blue-700",
    covered: "bg-green-100 text-green-700",
    cancelled: "bg-gray-100 text-gray-500",
  };
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${colors[status] || ""}`}>
      {status}
    </span>
  );
}

export default function AllShifts() {
  const [shifts, setShifts] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllShifts().then((r) => setShifts(r.data.shifts)).finally(() => setLoading(false));
  }, []);

  const filtered = filter === "all" ? shifts : shifts.filter((s) => s.status === filter);

  if (loading) return <div className="p-8 text-gray-400">Loading…</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">All Shifts</h1>
      <p className="text-gray-500 text-sm mb-6">Full shift log for your location</p>

      <div className="flex gap-2 mb-6 flex-wrap">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`text-sm px-4 py-1.5 rounded-full border transition capitalize ${
              filter === f
                ? "bg-indigo-600 text-white border-indigo-600"
                : "bg-white text-gray-600 border-gray-300 hover:border-indigo-400"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="text-gray-400 text-sm">No shifts found.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-4 py-3 text-left">Date</th>
                <th className="px-4 py-3 text-left">Time</th>
                <th className="px-4 py-3 text-left">Posted by</th>
                <th className="px-4 py-3 text-left">Note</th>
                <th className="px-4 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((shift) => (
                <tr key={shift.id} className="bg-white hover:bg-gray-50 transition">
                  <td className="px-4 py-3 font-medium text-gray-800">{shift.date}</td>
                  <td className="px-4 py-3 text-gray-500">{shift.start_time}–{shift.end_time}</td>
                  <td className="px-4 py-3 text-gray-600">{shift.owner?.name || "—"}</td>
                  <td className="px-4 py-3 text-gray-400 italic">{shift.note || "—"}</td>
                  <td className="px-4 py-3"><Badge status={shift.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
