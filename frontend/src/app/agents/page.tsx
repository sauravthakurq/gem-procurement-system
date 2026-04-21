"use client";

import { DashboardLayout } from "@/components/Sidebar";
import { useState, useEffect } from "react";

/**
 * AI Agents Page - Monitor and control all 8 procurement AI agents
 */

const AGENTS = [
  { name: "tender_drafter", alias: "The Spec Writer", desc: "Drafts complete GeM-compliant tender specifications from minimal officer input. Ensures all technical, commercial, and eligibility criteria are properly structured.", status: "active", decisions: 342, avgConf: 94.2, icon: "✍️", color: "#3b82f6" },
  { name: "vendor_scanner", alias: "The Background Checker", desc: "Performs comprehensive vendor due diligence including financial health analysis, legal compliance checks, and cartel detection.", status: "active", decisions: 1205, avgConf: 88.7, icon: "🔍", color: "#8b5cf6" },
  { name: "bid_evaluator", alias: "The Analyst", desc: "Evaluates bids using configurable weighted criteria across technical compliance, financial competitiveness, and past performance.", status: "active", decisions: 2891, avgConf: 91.3, icon: "📊", color: "#10b981" },
  { name: "fraud_detector", alias: "The CBI", desc: "Identifies bid rigging, cartel behavior, price manipulation, document fraud, and conflict of interest patterns using AI.", status: "active", decisions: 567, avgConf: 96.1, icon: "🚨", color: "#ef4444" },
  { name: "fair_price_ai", alias: "The Economist", desc: "Analyzes market data, historical procurement prices, and current bid amounts to estimate fair market prices and detect overpricing.", status: "active", decisions: 1023, avgConf: 85.4, icon: "💹", color: "#f59e0b" },
  { name: "compliance_auditor", alias: "The CA", desc: "Verifies procurement compliance against GFR 2017, CVC guidelines, GeM mandatory rules, and MSME reservation targets.", status: "active", decisions: 789, avgConf: 97.8, icon: "📜", color: "#06b6d4" },
  { name: "ra_monitor", alias: "The Watchdog", desc: "Monitors reverse auctions in real-time for bid sniping, synchronized bidding, unrealistic price drops, and manipulation.", status: "active", decisions: 156, avgConf: 92.5, icon: "👁️", color: "#ec4899" },
  { name: "audit_engine", alias: "The Accountant", desc: "Generates comprehensive procurement audit reports, verifies process integrity, and maintains the immutable audit trail.", status: "active", decisions: 445, avgConf: 93.9, icon: "📒", color: "#14b8a6" },
];

export default function AgentsPage() {
  const [showSettings, setShowSettings] = useState(false);
  const [llmConfig, setLlmConfig] = useState({
    engine: "groq",
    custom_api_url: "https://api.groq.com/openai/v1/chat/completions",
    custom_api_key: "",
    custom_model: "llama-3.1-8b-instant"
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("http://localhost:8000/api/v1/agents/settings")
      .then(res => res.json())
      .then(data => {
         if (data.data) {
           setLlmConfig(prev => ({...prev, ...data.data}));
         }
      })
      .catch(console.error);
  }, []);

  const saveSettings = async () => {
    setSaving(true);
    try {
      await fetch("http://localhost:8000/api/v1/agents/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(llmConfig)
      });
      alert("AI Configuration Updated Successfully! All agents will now use this setup.");
      setShowSettings(false);
    } catch(e) {
      alert("Failed to update AI settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <div>
          <h2 style={{ fontSize: "1.3rem", fontWeight: 700 }}>🤖 AI Procurement Agents</h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "0.25rem" }}>8 independent AI agents powering automated procurement intelligence</p>
        </div>
        <button id="ai-settings-btn" style={{ display: "none" }} onClick={() => setShowSettings(true)}></button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))", gap: "1.25rem" }}>
        {AGENTS.map((agent, i) => (
          <div key={agent.name} className="glass-card" style={{ padding: "1.5rem", animation: `fade-in 0.5s ease-out ${i * 0.06}s forwards`, position: "relative", overflow: "hidden" }}>
            {/* Top accent bar */}
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "3px", background: `linear-gradient(90deg, ${agent.color}, transparent)` }} />

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
              <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                <span style={{ fontSize: "2rem" }}>{agent.icon}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "1rem" }}>{agent.alias}</div>
                  <div style={{ fontSize: "0.75rem", color: agent.color, fontFamily: "monospace" }}>{agent.name}</div>
                </div>
              </div>
              <div className="agent-badge active">
                <span className="pulse" />
                Active
              </div>
            </div>

            <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", lineHeight: 1.5, marginBottom: "1.25rem" }}>{agent.desc}</p>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <div style={{ background: "var(--bg-elevated)", padding: "0.75rem", borderRadius: "8px", textAlign: "center" }}>
                <div style={{ fontSize: "1.25rem", fontWeight: 800, color: agent.color }}>{agent.decisions.toLocaleString()}</div>
                <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase" }}>Total Decisions</div>
              </div>
              <div style={{ background: "var(--bg-elevated)", padding: "0.75rem", borderRadius: "8px", textAlign: "center" }}>
                <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--status-success)" }}>{agent.avgConf}%</div>
                <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase" }}>Avg Confidence</div>
              </div>
            </div>

            <button style={{
              width: "100%", marginTop: "1rem", padding: "0.6rem",
              background: `${agent.color}22`, color: agent.color,
              border: `1px solid ${agent.color}44`, borderRadius: "8px",
              fontWeight: 600, fontSize: "0.8rem", cursor: "pointer",
              transition: "all 0.2s",
            }}>
              Invoke Agent →
            </button>
          </div>
        ))}
      </div>

      {/* AI Settings Modal */}
      {showSettings && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex",
          justifyContent: "center", alignItems: "center", padding: "2rem"
        }}>
          <div style={{
            background: "var(--bg-secondary)", borderRadius: "16px", padding: "2rem",
            width: "100%", maxWidth: "600px", boxShadow: "var(--shadow-elevated)", 
            border: "1px solid var(--border-subtle)"
          }} className="animate-fade-in">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <h2 style={{ fontSize: "1.25rem", fontWeight: 800 }}>⚙️ Global AI Engine Configuration</h2>
              <button onClick={() => setShowSettings(false)} style={{ background: "none", border: "none", fontSize: "1.5rem", cursor: "pointer", color: "var(--text-muted)" }}>&times;</button>
            </div>

            <div style={{ marginBottom: "1.5rem" }}>
              <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 600, fontSize: "0.9rem" }}>Select Primary AI Engine</label>
              <div style={{ display: "flex", gap: "1rem" }}>
                {["groq", "ollama", "custom"].map(engine => (
                  <label key={engine} style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer", 
                    padding: "0.75rem 1rem", border: "1px solid var(--border-subtle)", borderRadius: "8px", flex: 1,
                    background: llmConfig.engine === engine ? "var(--bg-elevated)" : "transparent",
                    borderColor: llmConfig.engine === engine ? "var(--gem-primary)" : "var(--border-subtle)" }}>
                    <input 
                      type="radio" 
                      name="engine" 
                      value={engine} 
                      checked={llmConfig.engine === engine}
                      onChange={(e) => setLlmConfig({...llmConfig, engine: e.target.value})}
                    />
                    <span style={{ textTransform: "capitalize", fontWeight: llmConfig.engine === engine ? 700 : 400 }}>
                      {engine === "custom" ? "Custom API" : engine}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {llmConfig.engine === "ollama" && (
              <div style={{ padding: "1rem", background: "rgba(59, 130, 246, 0.1)", borderRadius: "8px", marginBottom: "1.5rem", border: "1px solid rgba(59,130,246,0.3)" }}>
                <h4 style={{ fontWeight: 700, color: "#3b82f6", display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                  <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  Local AI Setup Instructions
                </h4>
                <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.5rem" }}>
                  Your data will never leave your machine. To use the local offline AI:
                </p>
                <ol style={{ fontSize: "0.85rem", color: "var(--text-secondary)", marginLeft: "1.2rem" }}>
                  <li>Install Ollama from <strong>ollama.com</strong></li>
                  <li>Open your terminal and run: <code style={{ background: "rgba(0,0,0,0.5)", padding: "0.2rem 0.4rem", borderRadius: "4px", color: "#fff" }}>ollama run llama3.1:8b</code></li>
                  <li>Keep it running in the background. The system will automatically connect to <strong>http://localhost:11434</strong></li>
                </ol>
              </div>
            )}

            {llmConfig.engine === "custom" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "1.5rem" }}>
                <div>
                  <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600, fontSize: "0.85rem" }}>OpenAI-Compatible API URL</label>
                  <input type="text" value={llmConfig.custom_api_url} onChange={(e) => setLlmConfig({...llmConfig, custom_api_url: e.target.value})} placeholder="e.g. https://api.openai.com/v1/chat/completions" style={{ width: "100%", padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "var(--bg-primary)", color: "var(--text-primary)" }} />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600, fontSize: "0.85rem" }}>API Key (Bearer Token)</label>
                  <input type="password" value={llmConfig.custom_api_key} onChange={(e) => setLlmConfig({...llmConfig, custom_api_key: e.target.value})} placeholder="sk-..." style={{ width: "100%", padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "var(--bg-primary)", color: "var(--text-primary)" }} />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600, fontSize: "0.85rem" }}>Model Name</label>
                  <input type="text" value={llmConfig.custom_model} onChange={(e) => setLlmConfig({...llmConfig, custom_model: e.target.value})} placeholder="e.g. gpt-4" style={{ width: "100%", padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "var(--bg-primary)", color: "var(--text-primary)" }} />
                </div>
              </div>
            )}

            <button 
              onClick={saveSettings} 
              disabled={saving}
              style={{ width: "100%", padding: "1rem", borderRadius: "8px", background: "var(--gradient-primary)", color: "white", fontWeight: 700, border: "none", cursor: saving ? "not-allowed" : "pointer" }}
            >
              {saving ? "Saving..." : "Save Configuration"}
            </button>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

