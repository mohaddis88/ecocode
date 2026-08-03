// components/AIChat.jsx - EcoCode AI Assistant

import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

// - EcoCode AI Icon - leaf + circuit SVG -----------------
function EcoAIIcon({ size = 24, pulse = false }) {
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M16 2L28 9V23L16 30L4 23V9L16 2Z" fill="rgba(250,174,43,0.12)" stroke="#faae2b" strokeWidth="1.2" />
        <line x1="10" y1="16" x2="13" y2="16" stroke="#4d7a60" strokeWidth="0.8" />
        <line x1="19" y1="16" x2="22" y2="16" stroke="#4d7a60" strokeWidth="0.8" />
        <line x1="16" y1="10" x2="16" y2="13" stroke="#4d7a60" strokeWidth="0.8" />
        <line x1="16" y1="19" x2="16" y2="22" stroke="#4d7a60" strokeWidth="0.8" />
        <line x1="11" y1="11" x2="13" y2="13" stroke="#4d7a60" strokeWidth="0.8" />
        <line x1="19" y1="19" x2="21" y2="21" stroke="#4d7a60" strokeWidth="0.8" />
        <path d="M16 13C16 13 19.5 13.5 19.5 16.5C19.5 19 17.5 20 16 20C16 20 16 17 13.5 16C11.5 15.2 12 13 16 13Z" fill="#27b67a" opacity="0.9" />
        <path d="M16 20C16 20 16 17 14 15.5" stroke="#0b1a14" strokeWidth="0.6" />
        <circle cx="10" cy="16" r="1" fill="#faae2b" />
        <circle cx="22" cy="16" r="1" fill="#faae2b" />
        <circle cx="16" cy="10" r="1" fill="#0a9396" />
        <circle cx="16" cy="22" r="1" fill="#0a9396" />
      </svg>
      {pulse && (
        <motion.div className="absolute inset-0 rounded-full" style={{ border: "1.5px solid #faae2b" }}
          animate={{ scale: [1, 1.5], opacity: [0.6, 0] }} transition={{ duration: 1.5, repeat: Infinity }} />
      )}
    </div>
  );
}

function buildSystemPrompt(report, sharedCode) {
  const score = Math.round(report.efficiency_score || 0);
  const patterns = report.patterns_found || 0;
  const co2 = report.carbon?.co2_grams || 0;
  const device = report.device_type || "laptop";
  const cpu = (report.runtime?.cpu_percent || 0).toFixed(1);
  const mem = (report.runtime?.peak_memory_kb || 0).toFixed(2);
  const time = (report.runtime?.execution_time_s || 0).toFixed(3);
  const recs = (report.recommendations || []).slice(0, 8);

  const recText = recs.map((r, i) =>
    `${i + 1}. [${(r.severity || "low").toUpperCase()}] ${r.pattern_name} - Line ${r.line_number}\n   Problem: ${r.description}\n   Green fix:\n${r.green_code}\n   Saving: ~${r.estimated_saving_pct || 0}%`
  ).join("\n\n");

  const codeSection = sharedCode
    ? `\n\n== FULL SOURCE CODE (user has explicitly shared this) ==\n\`\`\`python\n${sharedCode}\n\`\`\`\nYou have full access to this code. You may:\n- Explain what the full code does\n- Rewrite the entire file in a greener, more efficient way - provide the COMPLETE rewritten file, not just snippets\n- Debug any bugs or logic errors\n- Refactor specific functions if asked\n- Answer any coding question about this specific file\nWhen the user asks for a rewrite or fix, always provide the COMPLETE working code, not partial examples.`
    : `\n\nThe user has NOT shared their source code. You only have the analysis report above.\nIf they ask you to view or rewrite their code, tell them to enable "Share my source code" in the chat toggle.`;

  return `You are EcoCode AI, a helpful green software engineering assistant inside the EcoCode platform.

== THIS ANALYSIS REPORT ==
Score: ${score}/100
Patterns found: ${patterns}
Device: ${device} | CO2/run: ${co2 < 0.001 ? "<0.001" : co2.toFixed(8)}g
CPU: ${cpu}% | Memory: ${mem}KB | Time: ${time}s
Grid: Malaysia Peninsular - 774 gCO2/kWh (Suruhanjaya Tenaga, 2022)

== DETECTED PATTERNS ==
${recText || "None - clean code."}
${codeSection}

== BEHAVIOUR ==
- Be direct and helpful. Answer whatever the user asks.
- When providing code fixes or rewrites, always give COMPLETE, runnable code - never truncate with "..." or "rest of code here"
- Use plain English. Keep it concise unless detail is requested.
- Ground carbon/metric claims in the numbers above.
- Built by Alamin Mohaddis Hasan, EcoCode FYP-2, SEGi University.`;
}

function getSuggestions(report, hasSharedCode) {
  const base = ["Why is my score low?", "Which fix saves the most energy?"];
  const recs = report.recommendations || [];
  if (recs.length > 0) base.push(`Explain the ${recs[0].pattern_name} issue`);
  if (hasSharedCode) {
    base.push("Can you rewrite my whole file in a greener way?");
  } else {
    base.push("What does this score mean for the environment?");
  }
  return base.slice(0, 4);
}

// - Message bubble ----------------------------
function MessageBubble({ msg }) {
  const isUser = msg.role === "user";

  const renderFormattedText = (text) => {
    return text.split("\n").map((line, i) => {
      if (line.trim() === "") return <div key={i} className="h-2" />;

      const parts = line.split(/(\*\*.*?\*\*)/g);
      
      const formattedLine = parts.map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <strong key={index} style={{ color: "#faae2b" }}>
              {part.slice(2, -2)}
            </strong>
          );
        }
        return part;
      });

      if (line.trim().startsWith("- ") || line.trim().startsWith("• ") || line.trim().match(/^\d+\.\s/)) {
        return (
          <p key={i} className="mb-1 pl-3 relative" style={{ color: "#8db89e" }}>
            <span className="absolute left-0 top-0" style={{ color: "#27b67a" }}>
              {line.trim().match(/^\d+\.\s/) ? "" : "→ "}
            </span>
            {formattedLine}
          </p>
        );
      }

      return <p key={i} className="mb-1.5">{formattedLine}</p>;
    });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
      className={`flex gap-2.5 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      <div className="shrink-0 mt-0.5">
        {isUser ? (
          <div className="w-7 h-7 rounded-lg flex items-center justify-center font-mono text-xs font-bold"
            style={{ background: "rgba(250,174,43,0.15)", border: "1px solid rgba(250,174,43,0.3)", color: "#faae2b" }}>
            U
          </div>
        ) : (
          <EcoAIIcon size={28} />
        )}
      </div>
      <div className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${isUser ? "rounded-tr-sm" : "rounded-tl-sm"}`}
        style={
          isUser
            ? { background: "rgba(250,174,43,0.12)", border: "1px solid rgba(250,174,43,0.2)", color: "#f2f7f5" }
            : { background: "rgba(23,46,31,0.9)", border: "1px solid #234d32", color: "#f2f7f5" }
        }>
        {renderFormattedText(msg.content)}
        {msg.streaming && (
          <span className="inline-flex gap-1 ml-1">
            {[0, 1, 2].map((i) => (
              <motion.span key={i} className="w-1 h-1 rounded-full inline-block" style={{ background: "#faae2b" }}
                animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }} />
            ))}
          </span>
        )}
      </div>
    </motion.div>
  );
}

// - Main AIChat component ------------------------
export default function AIChat({ report, code = null }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState("");
  const [shareCode, setShareCode] = useState(false); 
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auto-start chat on mount
  useEffect(() => {
    if (!started) {
      setStarted(true);
      setLoading(true);

      const score = Math.round(report.efficiency_score || 0);
      const patterns = report.patterns_found || 0;
      const co2 = report.carbon?.co2_grams || 0;

      const opening = `Hi! I've read your full analysis report.\n\nYour efficiency score is **${score}/100** with **${patterns} pattern${patterns !== 1 ? "s" : ""}** detected.\nCO₂ per execution: **${co2 < 0.001 ? "<0.001" : co2.toFixed(6)}g**\n\n${
        patterns === 0
          ? "Great news - no energy issues found! Ask me anything about your results."
          : `I can explain any of the ${patterns} issues found, help you prioritize fixes, or calculate your CO₂ impact at scale.`
      }\n\n${code ? 'If you\'d like me to also help debug or rewrite your actual code, turn on "Share my source code" below.' : ""}\n\nWhat would you like to know?`;

      setMessages([{ role: "assistant", content: opening }]);
      setLoading(false);
    }
  }, [started, report, code]);

  const sendMessage = async (text) => {
    if (!text.trim() || loading) return;
    setError("");
    if (!API_KEY) {
      setError("VITE_GEMINI_API_KEY is not set in your .env file.");
      return;
    }

    const userMsg = { role: "user", content: text.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);
    setMessages((prev) => [...prev, { role: "assistant", content: "", streaming: true }]);

    try {
      const systemPrompt = buildSystemPrompt(report, shareCode ? code : null);
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents: newMessages.map(m => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.content }],
            })),
            generationConfig: { maxOutputTokens: 8192, temperature: 0.7, topK: 40, topP: 0.95 },
            safetySettings: [
              { category: 'HARM_CATEGORY_HARASSMENT',        threshold: 'BLOCK_NONE' },
              { category: 'HARM_CATEGORY_HATE_SPEECH',       threshold: 'BLOCK_NONE' },
              { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
              { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
            ],
          }),
        }
      );

      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || `API error ${response.status}`);

      const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Sorry, I could not generate a response.";
      setMessages((prev) => [...prev.slice(0, -1), { role: "assistant", content: reply }]);
    } catch (err) {
      setMessages((prev) => prev.slice(0, -1));
      setError(
        err.message?.includes("API key") || err.message?.includes("API_KEY_INVALID")
          ? "Invalid Gemini API key. Check VITE_GEMINI_API_KEY in .env."
          : `Error: ${err.message}`,
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };
  const suggestions = getSuggestions(report, shareCode && !!code);

  return (
    <div className="w-full">
      <div className="w-full rounded-2xl overflow-hidden"
        style={{
          background: "rgba(11,26,20,0.95)",
          border: "1px solid rgba(250,174,43,0.2)",
          boxShadow: "0 0 40px rgba(250,174,43,0.08), 0 0 80px rgba(39,182,122,0.04)",
        }}>
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: "1px solid #234d32", background: "rgba(23,46,31,0.8)" }}>
          <div className="flex items-center gap-3">
            <EcoAIIcon size={28} />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-bold" style={{ color: "#faae2b" }}>EcoCode AI</span>
                <span className="chip chip-green text-xs px-2 py-0.5 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#27b67a] animate-pulse" /> Online
                </span>
              </div>
              <p className="font-mono text-xs" style={{ color: "#4d7a60" }}>Powered by Gemini 2.5 Flash</p>
            </div>
          </div>
        </div>

        {/* Source code consent toggle */}
        <div className="px-5 py-3 flex items-center justify-between gap-3"
          style={{ borderBottom: "1px solid #234d32", background: shareCode ? "rgba(39,182,122,0.06)" : "rgba(244,162,97,0.04)" }}>
          <div className="flex-1 min-w-0">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input type="checkbox" checked={shareCode} disabled={!code} onChange={(e) => setShareCode(e.target.checked)}
                className="w-4 h-4 rounded shrink-0 cursor-pointer" style={{ accentColor: "#27b67a" }} />
              <span className="font-mono text-xs font-bold" style={{ color: shareCode ? "#27b67a" : "#8db89e" }}>
                Share my source code with AI
              </span>
            </label>
            <p className="font-mono text-xs mt-1" style={{ color: "#4d7a60" }}>
              {!code
                ? "Not available - code is not stored, only saved in-session right after analysis."
                : shareCode
                  ? "Enabled - your code is sent to Google Gemini for this chat only. Never stored in our database."
                  : "Off by default. Enabling lets the AI debug, explain, or rewrite your actual code (not just patterns)."}
            </p>
          </div>
        </div>

        {/* Messages */}
        <div className="flex flex-col gap-4 p-5 overflow-y-auto" style={{ height: 450 }}>
          {loading && messages.length === 0 && (
            <div className="flex items-center gap-3">
              <EcoAIIcon size={28} />
              <div className="flex gap-1.5">
                {[0, 1, 2].map((i) => (
                  <motion.div key={i} className="w-2 h-2 rounded-full" style={{ background: "#faae2b" }}
                    animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }} />
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <MessageBubble key={i} msg={msg} />
          ))}

          {messages.length === 1 && !loading && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
              className="flex flex-wrap gap-2">
              {suggestions.map((q, i) => (
                <button key={i} onClick={() => sendMessage(q)} className="font-mono text-xs px-3 py-2 rounded-xl transition-all text-left"
                  style={{ color: "#8db89e", background: "rgba(23,46,31,0.9)", border: "1px solid #234d32" }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(250,174,43,0.3)"; e.currentTarget.style.color = "#faae2b"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = "#234d32"; e.currentTarget.style.color = "#8db89e"; }}>
                  {q}
                </button>
              ))}
            </motion.div>
          )}

          {error && (
            <div className="rounded-xl px-4 py-3 text-sm font-mono" style={{ background: "rgba(250,82,70,0.08)", border: "1px solid rgba(250,82,70,0.2)", color: "#fa5246" }}>
              ⚠ {error}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} style={{ borderTop: "1px solid #234d32", padding: "1rem 1.25rem", background: "rgba(23,46,31,0.6)" }}
          className="flex gap-3 items-end">
          <div className="flex-1">
            <textarea ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
              placeholder="Ask about your report... (Enter to send)" rows={1} disabled={loading}
              className="w-full resize-none font-mono text-sm rounded-xl px-4 py-3 transition-all"
              style={{ background: "rgba(11,26,20,0.9)", border: "1.5px solid #234d32", color: "#f2f7f5", outline: "none", lineHeight: "1.5" }}
              onFocus={(e) => (e.target.style.borderColor = "#faae2b")} onBlur={(e) => (e.target.style.borderColor = "#234d32")} />
            <p className="font-mono text-xs mt-1.5" style={{ color: "#4d7a60" }}>Enter to send · Shift+Enter for new line</p>
          </div>
          <button type="submit" disabled={loading || !input.trim()} className="shrink-0 w-11 h-11 rounded-xl flex items-center justify-center font-bold text-lg transition-all"
            style={{
              background: loading || !input.trim() ? "rgba(250,174,43,0.2)" : "#faae2b",
              color: loading || !input.trim() ? "#4d7a60" : "#00473e",
              cursor: loading || !input.trim() ? "not-allowed" : "pointer",
            }}>
            {loading ? <motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>↻</motion.span> : "→"}
          </button>
        </form>
      </div>
    </div>
  );
}