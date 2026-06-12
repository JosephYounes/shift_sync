import { useEffect, useState } from "react";
import { getMyShifts, createShift, deleteShift, updateShift } from "../api";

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

const emptyForm = { date: "", start_time: "", end_time: "", note: "" };

export default function MyShifts() {
  const [shifts, setShifts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getMyShifts().then((r) => setShifts(r.data.shifts));
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await createShift(form);
      setShifts([res.data.shift, ...shifts]);
      setForm(emptyForm);
      setShowForm(false);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to post shift");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (id) => {
    await updateShift(id, { status: "cancelled" });
    setShifts(shifts.map((s) => (s.id === id ? { ...s, status: "cancelled" } : s)));
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this shift?")) return;
    await deleteShift(id);
    setShifts(shifts.filter((s) => s.id !== id));
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">My Shifts</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
        >
          {showForm ? "Cancel" : "+ Post shift"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-gray-200 rounded-xl p-5 mb-6 shadow-sm space-y-4"
        >
          <h2 className="font-semibold text-gray-700">Post a shift for coverage</h2>
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Date</label>
              <input
                type="date"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Start time</label>
              <input
                type="time"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                value={form.start_time}
                onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">End time</label>
              <input
                type="time"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                value={form.end_time}
                onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Note (optional)</label>
            <input
              type="text"
              placeholder="e.g. Family emergency, can't make it"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-5 py-2 rounded-lg transition disabled:opacity-50"
          >
            {saving ? "Posting…" : "Post shift"}
          </button>
        </form>
      )}

      {shifts.length === 0 ? (
        <p className="text-gray-400 text-sm">You haven't posted any shifts yet.</p>
      ) : (
        <div className="space-y-3">
          {shifts.map((shift) => (
            <div key={shift.id} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-gray-800">{shift.date}</span>
                  <Badge status={shift.status} />
                </div>
                <p className="text-sm text-gray-500">{shift.start_time} – {shift.end_time}</p>
                {shift.note && <p className="text-xs text-gray-400 mt-0.5 italic">{shift.note}</p>}
              </div>
              {shift.status === "open" && (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleCancel(shift.id)}
                    className="text-xs text-gray-500 hover:text-gray-700 border border-gray-300 rounded-lg px-3 py-1.5 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleDelete(shift.id)}
                    className="text-xs text-red-500 hover:text-red-700 border border-red-200 rounded-lg px-3 py-1.5 transition"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
