import { useEffect, useState } from "react";
import { getPendingSwaps, approveSwap, denySwap } from "../api";

export default function Approvals() {
  const [swaps, setSwaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState({});
  const [processing, setProcessing] = useState({});

  useEffect(() => {
    getPendingSwaps()
      .then((r) => setSwaps(r.data.swap_requests))
      .finally(() => setLoading(false));
  }, []);

  const handle = async (id, action) => {
    setProcessing((p) => ({ ...p, [id]: true }));
    try {
      const note = notes[id] || "";
      if (action === "approve") await approveSwap(id, note);
      else await denySwap(id, note);
      setSwaps((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      alert(err.response?.data?.error || "Action failed");
    } finally {
      setProcessing((p) => ({ ...p, [id]: false }));
    }
  };

  if (loading) return <div className="p-8 text-gray-400">Loading…</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Pending Approvals</h1>
      <p className="text-gray-500 text-sm mb-6">
        Review swap requests from your team
      </p>

      {swaps.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-lg">All caught up</p>
          <p className="text-sm mt-1">No pending swap requests</p>
        </div>
      ) : (
        <div className="space-y-5">
          {swaps.map((swap) => (
            <div key={swap.id} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-semibold text-gray-800">
                    {swap.shift?.date} · {swap.shift?.start_time}–{swap.shift?.end_time}
                  </p>
                  <p className="text-sm text-gray-500 mt-0.5">
                    <span className="font-medium text-indigo-600">{swap.requester_name}</span> wants to cover this shift
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Originally posted by shift owner (ID #{swap.shift?.owner_id})
                  </p>
                  {swap.shift?.note && (
                    <p className="text-xs text-gray-400 mt-1 italic">"{swap.shift.note}"</p>
                  )}
                </div>
              </div>

              <div className="mb-3">
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Add a note (optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Approved — thanks for covering"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  value={notes[swap.id] || ""}
                  onChange={(e) => setNotes({ ...notes, [swap.id]: e.target.value })}
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => handle(swap.id, "approve")}
                  disabled={processing[swap.id]}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white text-sm font-medium py-2 rounded-lg transition disabled:opacity-50"
                >
                  {processing[swap.id] ? "…" : "Approve"}
                </button>
                <button
                  onClick={() => handle(swap.id, "deny")}
                  disabled={processing[swap.id]}
                  className="flex-1 bg-white hover:bg-red-50 text-red-600 border border-red-200 text-sm font-medium py-2 rounded-lg transition disabled:opacity-50"
                >
                  {processing[swap.id] ? "…" : "Deny"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
