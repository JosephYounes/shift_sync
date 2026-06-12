import { useEffect, useState } from "react";
import { getOpenShifts, volunteerForShift } from "../api";
import { useAuth } from "../context/AuthContext";

export default function OpenShifts() {
  const { user } = useAuth();
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [volunteered, setVolunteered] = useState(new Set());
  const [errors, setErrors] = useState({});

  useEffect(() => {
    getOpenShifts()
      .then((r) => setShifts(r.data.shifts))
      .finally(() => setLoading(false));
  }, []);

  const handleVolunteer = async (shiftId) => {
    try {
      await volunteerForShift(shiftId);
      setVolunteered((prev) => new Set([...prev, shiftId]));
      setErrors((prev) => ({ ...prev, [shiftId]: null }));
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        [shiftId]: err.response?.data?.error || "Failed to volunteer",
      }));
    }
  };

  const myOpenShifts = shifts.filter((s) => s.owner_id !== user.id);

  if (loading) return <div className="p-8 text-gray-400">Loading shifts…</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Open Shifts</h1>
      <p className="text-gray-500 text-sm mb-6">
        Shifts at <strong>{user.location}</strong> that need coverage
      </p>

      {myOpenShifts.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-lg">No open shifts right now</p>
          <p className="text-sm mt-1">Check back later or post your own shift for coverage</p>
        </div>
      ) : (
        <div className="space-y-4">
          {myOpenShifts.map((shift) => (
            <div key={shift.id} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-semibold text-gray-800 text-lg">{shift.date}</div>
                  <div className="text-gray-500 text-sm mt-0.5">
                    {shift.start_time} – {shift.end_time}
                  </div>
                  {shift.note && (
                    <p className="text-sm text-gray-400 mt-1 italic">"{shift.note}"</p>
                  )}
                  <p className="text-xs text-gray-400 mt-2">
                    Posted by <span className="font-medium">{shift.owner?.name}</span>
                  </p>
                </div>
                <div className="ml-4 flex-shrink-0">
                  {volunteered.has(shift.id) ? (
                    <span className="text-sm text-green-600 font-medium bg-green-50 px-3 py-1.5 rounded-lg">
                      ✓ Volunteered
                    </span>
                  ) : (
                    <button
                      onClick={() => handleVolunteer(shift.id)}
                      className="text-sm bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2 rounded-lg transition"
                    >
                      Cover this shift
                    </button>
                  )}
                </div>
              </div>
              {errors[shift.id] && (
                <p className="text-red-500 text-xs mt-2">{errors[shift.id]}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
