// pages/History.jsx - EcoCode v2
// HappyHues #5 palette. Waits for auth before fetching.

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

function ScoreBadge({ score }) {
  const color = score >= 70 ? "#27b67a" : score >= 40 ? "#f4a261" : "#fa5246";
  return (
    <div
      className="w-12 h-12 rounded-xl flex items-center justify-center font-display font-bold text-sm shrink-0"
      style={{
        background: `${color}12`,
        border: `1.5px solid ${color}35`,
        color,
      }}
    >
      {Math.round(score)}
    </div>
  );
}

function CO2Badge({ co2 }) {
  let label, color;
  if (co2 < 0.001) {
    label = "Clean";
    color = "#27b67a";
  } else if (co2 < 0.01) {
    label = "Light";
    color = "#84cc16";
  } else if (co2 < 0.1) {
    label = "Moderate";
    color = "#f4a261";
  } else if (co2 < 1.0) {
    label = "Heavy";
    color = "#faae2b";
  } else {
    label = "Critical";
    color = "#fa5246";
  }
  return (
    <div className="flex items-center gap-1.5">
      <div
        className="w-2 h-2 rounded-full animate-pulse"
        style={{ background: color }}
      />
      <span className="font-mono text-xs" style={{ color }}>
        {label}
      </span>
    </div>
  );
}

function formatDate(iso) {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleString("en-MY", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function History() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const { user, loading: authLoading, getToken } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/auth");
      return;
    }
    const fetch_ = async () => {
      setLoading(true);
      setError(null);
      try {
        const token = await getToken();
        if (!token)
          throw new Error("Could not get auth token. Please sign in again.");
        const res = await fetch(`${API_URL}/reports`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
        if (res.status === 401)
          throw new Error(
            "Session expired. Please sign out and sign in again.",
          );
        if (!res.ok)
          throw new Error(`Server error (${res.status}). Please try again.`);
        const data = await res.json();
        setReports(Array.isArray(data.reports) ? data.reports : []);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetch_();
  }, [user, authLoading]);

  const handleDelete = async (e, rid) => {
    e.stopPropagation();
    if (!confirm("Delete this report? This cannot be undone.")) return;
    setDeleting(rid);
    try {
      const token = await getToken();
      await fetch(`${API_URL}/reports/${rid}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      setReports((p) => p.filter((r) => (r.report_id || r.id) !== rid));
    } catch {
      /* optimistic removal already done */
    } finally {
      setDeleting(null);
    }
  };

  if (authLoading)
    return (
      <div className="min-h-screen pt-16 flex items-center justify-center">
        <div
          className="w-10 h-10 border-2 border-t-transparent rounded-full animate-spin"
          style={{ borderColor: "#faae2b", borderTopColor: "transparent" }}
        />
      </div>
    );

  return (
    <div className="min-h-screen pt-24 pb-16 px-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-end justify-between mb-8"
        >
          <div>
            <span className="eyebrow">History</span>
            <h1 className="font-display text-4xl text-[#f2f7f5] mt-1">
              Analysis History
            </h1>
            <p className="text-base mt-1" style={{ color: "#8db89e" }}>
              Track your green coding progress over time.
            </p>
          </div>
          <button
            onClick={() => navigate("/workspace")}
            className="btn-primary text-sm py-2.5 px-5"
          >
            New Analysis +
          </button>
        </motion.div>

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center py-20 gap-4">
            <div
              className="w-10 h-10 border-2 border-t-transparent rounded-full animate-spin"
              style={{ borderColor: "#faae2b", borderTopColor: "transparent" }}
            />
            <span className="font-mono text-sm" style={{ color: "#8db89e" }}>
              Loading your reports...
            </span>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-2xl p-8 text-center"
            style={{
              background: "rgba(23,46,31,0.8)",
              border: "1px solid rgba(250,82,70,0.2)",
            }}
          >
            <p className="font-mono mb-4" style={{ color: "#fa5246" }}>
              ⚠ {error}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="font-mono text-sm underline"
              style={{ color: "#faae2b" }}
            >
              Retry
            </button>
          </motion.div>
        )}

        {/* Empty */}
        {!loading && !error && reports.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-2xl p-16 text-center"
            style={{
              background: "rgba(23,46,31,0.8)",
              border: "1px solid #234d32",
            }}
          >
            <div className="text-6xl mb-4">📊</div>
            <h3 className="font-display text-2xl text-[#f2f7f5] mb-2">
              No analyses yet
            </h3>
            <p className="mb-6" style={{ color: "#8db89e" }}>
              Run your first analysis to start tracking your code's carbon
              footprint.
            </p>
            <button
              onClick={() => navigate("/workspace")}
              className="btn-primary"
            >
              Analyze Code →
            </button>
          </motion.div>
        )}

        {/* Reports list */}
        {!loading && !error && reports.length > 0 && (
          <div className="space-y-3">
            {/* Summary */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="rounded-xl px-5 py-3 flex flex-wrap gap-6 font-mono text-sm mb-2"
              style={{
                background: "rgba(23,46,31,0.8)",
                border: "1px solid #234d32",
              }}
            >
              <span style={{ color: "#8db89e" }}>
                <span className="font-bold" style={{ color: "#faae2b" }}>
                  {reports.length}
                </span>{" "}
                total
              </span>
              <span style={{ color: "#8db89e" }}>
                Avg score:{" "}
                <span className="font-bold" style={{ color: "#27b67a" }}>
                  {Math.round(
                    reports.reduce((s, r) => s + (r.efficiency_score || 0), 0) /
                      reports.length,
                  )}
                </span>
              </span>
              <span style={{ color: "#8db89e" }}>
                Total CO2:{" "}
                <span className="font-bold" style={{ color: "#0a9396" }}>
                  {reports
                    .reduce((s, r) => s + (r.co2_grams || 0), 0)
                    .toFixed(6)}
                  g
                </span>
              </span>
              {/* Grid background - same as landing page */}
              <div className="fixed inset-0 pointer-events-none"
                style={{
                  backgroundImage:
                    'linear-gradient(rgba(250,174,43,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(250,174,43,0.04) 1px, transparent 1px)',
                  backgroundSize: '64px 64px',
                }} />
            </motion.div>

            {reports.map((r, i) => {
              const rid = r.report_id || r.id;
              return (
                <motion.div
                  key={rid || i}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  onClick={() =>
                    navigate(`/dashboard/${rid}`, { state: { result: r } })
                  }
                  className="rounded-2xl px-5 py-4 flex items-center gap-4 cursor-pointer transition-all group"
                  style={{
                    background: "rgba(23,46,31,0.8)",
                    border: "1px solid #234d32",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.borderColor = "rgba(250,174,43,0.3)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.borderColor = "#234d32")
                  }
                >
                  <ScoreBadge score={r.efficiency_score || 0} />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-display text-sm text-[#f2f7f5] group-hover:text-[#faae2b] transition-colors">
                        Score: {Math.round(r.efficiency_score || 0)} / 100
                      </span>
                      <CO2Badge co2={r.co2_grams || 0} />
                      {r.device_type && (
                        <span
                          className="font-mono text-xs capitalize"
                          style={{ color: "#4d7a60" }}
                        >
                          {r.device_type}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-1 flex-wrap">
                      <span
                        className="font-mono text-xs"
                        style={{ color: "#8db89e" }}
                      >
                        {r.patterns_found || 0} pattern
                        {(r.patterns_found || 0) !== 1 ? "s" : ""} found
                      </span>
                      <span
                        className="font-mono text-xs"
                        style={{ color: "#4d7a60" }}
                      >
                        {formatDate(r.created_at)}
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0 hidden sm:block">
                    <span
                      className="font-mono text-xs block"
                      style={{ color: "#4d7a60" }}
                    >
                      CO2
                    </span>
                    <span
                      className="font-display text-sm font-bold"
                      style={{ color: "#faae2b" }}
                    >
                      {(r.co2_grams || 0) < 0.001
                        ? "<0.001"
                        : (r.co2_grams || 0).toFixed(6)}
                      g
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="text-lg transition-colors"
                      style={{ color: "#4d7a60" }}
                    >
                      →
                    </span>
                    <button
                      onClick={(e) => handleDelete(e, rid)}
                      disabled={deleting === rid}
                      className="p-1.5 rounded-lg transition-all"
                      style={{ color: "#4d7a60" }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.color = "#fa5246")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.color = "#4d7a60")
                      }
                      title="Delete report"
                    >
                      {deleting === rid ? (
                        <span className="font-mono text-xs">...</span>
                      ) : (
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          strokeWidth="2" // This makes the bin lines "a bit bold"
                          stroke="currentColor" // Automatically inherits the style/hover colors above
                          className="w-4 h-4" // Controls the size of the bin icon
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                          />
                        </svg>
                      )}
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
