import re

with open("frontend/src/app/draft-report/page.tsx", "r") as f:
    content = f.read()

start_marker = "{/* CHARTS ROW 1: Bar + Pie */}"
end_marker = "{/* Link to 3D Simulation */}"

before = content.split(start_marker)[0]
after = end_marker + content.split(end_marker)[1]

new_ui = """      {/* 🟢 SYSTEM INITIALIZATION: MULTI-AGENT PIPELINE EXECUTION */}
      <div style={{ marginBottom: "2.5rem" }}>
        <h3 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#16a34a", display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
          <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#16a34a", boxShadow: "0 0 8px #16a34a" }} />
          SYSTEM INITIALIZATION: MULTI-AGENT PIPELINE EXECUTION
        </h3>
        <p style={{ color: "#475569", marginBottom: "1.5rem", lineHeight: 1.6 }}>The AI Evaluation Engine has processed the master dataset for the aforementioned tender. Below is the live execution dashboard and the subsequent audit logs based on the 7-node evaluation architecture.</p>
        
        <div style={{ background: "white", borderRadius: "12px", border: "1px solid #e2e8f0", overflow: "hidden", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0", textAlign: "left" }}>
                <th style={{ padding: "1rem", color: "#0f172a", fontWeight: 700 }}>Node</th>
                <th style={{ padding: "1rem", color: "#0f172a", fontWeight: 700 }}>AI Agent Name</th>
                <th style={{ padding: "1rem", color: "#0f172a", fontWeight: 700 }}>Execution Status</th>
                <th style={{ padding: "1rem", color: "#0f172a", fontWeight: 700 }}>Metric / Score</th>
                <th style={{ padding: "1rem", color: "#0f172a", fontWeight: 700 }}>Output Summary</th>
              </tr>
            </thead>
            <tbody>
              {[
                { node: "01", key: "vendor_scanner", name: "Vendor Scanner", metric: "Risk Index" },
                { node: "02", key: "bid_evaluator", name: "Bid Evaluator", metric: "Anomalies" },
                { node: "03", key: "fraud_detector", name: "Fraud Detector", metric: "Alert Level" },
                { node: "04", key: "fair_price_ai", name: "Fair Price AI", metric: "Confidence" },
                { node: "05", key: "compliance_auditor", name: "Compliance Auditor", metric: "Bypass Rate" },
                { node: "06", key: "ra_monitor", name: "RA Monitor", metric: "Severity" },
                { node: "07", key: "audit_engine", name: "Audit Engine", metric: "Final" }
              ].map((row, i) => {
                const agent = agents[row.key] || {};
                return (
                  <tr key={i} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "1rem", fontWeight: 600, color: "#64748b" }}>{row.node}</td>
                    <td style={{ padding: "1rem", fontWeight: 700, color: "#0f172a" }}>{row.name}</td>
                    <td style={{ padding: "1rem", color: "#16a34a", fontWeight: 700 }}>✔️ COMPLETED</td>
                    <td style={{ padding: "1rem", fontWeight: 600 }}>{agent.score !== undefined ? `${agent.score} (${row.metric})` : `Logged`}</td>
                    <td style={{ padding: "1rem", color: "#475569" }}>{agent.summary || "Agent task completed successfully."}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 📑 DETAILED AGENT AUDIT LOGS */}
      <h3 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#0f172a", marginBottom: "1.5rem", borderBottom: "2px solid #e2e8f0", paddingBottom: "0.5rem" }}>
        📑 DETAILED AGENT AUDIT LOGS
      </h3>

      {(() => {
        const renderMarkdown = (text) => {
          if (!text) return <p style={{ color: "#94a3b8", fontStyle: "italic" }}>Awaiting execution data...</p>;
          return (
            <div className="markdown-body" style={{ fontSize: "0.95rem", color: "#334155", lineHeight: 1.7 }}>
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
                table: ({node, ...props}) => <div style={{ overflowX: "auto", margin: "1rem 0" }}><table style={{ width: "100%", borderCollapse: "collapse", border: "1px solid #e2e8f0" }} {...props} /></div>,
                th: ({node, ...props}) => <th style={{ background: "#f8fafc", padding: "0.75rem 1rem", textAlign: "left", borderBottom: "2px solid #cbd5e1", color: "#0f172a", fontWeight: 700 }} {...props} />,
                td: ({node, ...props}) => <td style={{ padding: "0.75rem 1rem", borderBottom: "1px solid #e2e8f0", color: "#475569" }} {...props} />,
                h3: ({node, ...props}) => <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#0f172a", marginTop: "1rem", marginBottom: "0.5rem" }} {...props} />,
                ul: ({node, ...props}) => <ul style={{ paddingLeft: "1.5rem", margin: "1rem 0" }} {...props} />,
                li: ({node, ...props}) => <li style={{ marginBottom: "0.5rem" }} {...props} />,
                strong: ({node, ...props}) => <strong style={{ color: "#0f172a", fontWeight: 700 }} {...props} />,
                blockquote: ({node, ...props}) => <blockquote style={{ borderLeft: "4px solid #3b82f6", background: "#eff6ff", padding: "1rem", margin: "1rem 0", borderRadius: "0 8px 8px 0", color: "#1e40af", fontWeight: 600 }} {...props} />,
                p: ({node, ...props}) => <p style={{ marginBottom: "1rem" }} {...props} />,
              }}>
                {text}
              </ReactMarkdown>
            </div>
          );
        };

        const getRaw = (key) => agents[key]?.details?.raw_text || "";

        return (
          <div style={{ display: "flex", flexDirection: "column", gap: "2rem", marginBottom: "3rem" }}>
            
            <div style={{ background: "#ffffff", padding: "1.5rem 2rem", borderRadius: "12px", border: "1px solid #e2e8f0", borderLeft: "4px solid #8b5cf6", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }}>
              <h4 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#4c1d95", marginBottom: "1rem", textTransform: "uppercase" }}>[NODE 05] COMPLIANCE AUDITOR LOGS</h4>
              {renderMarkdown(getRaw("compliance_auditor"))}
            </div>

            <div style={{ background: "#ffffff", padding: "1.5rem 2rem", borderRadius: "12px", border: "1px solid #e2e8f0", borderLeft: "4px solid #ef4444", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }}>
              <h4 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#991b1b", marginBottom: "1rem", textTransform: "uppercase" }}>[NODE 03] FRAUD DETECTOR LOGS</h4>
              {renderMarkdown(getRaw("fraud_detector"))}
            </div>

            <div style={{ background: "#ffffff", padding: "1.5rem 2rem", borderRadius: "12px", border: "1px solid #e2e8f0", borderLeft: "4px solid #3b82f6", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }}>
              <h4 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#1e40af", marginBottom: "1rem", textTransform: "uppercase" }}>[NODE 01] VENDOR SCANNER LOGS</h4>
              {renderMarkdown(getRaw("vendor_scanner"))}
            </div>

            <div style={{ background: "#ffffff", padding: "1.5rem 2rem", borderRadius: "12px", border: "1px solid #e2e8f0", borderLeft: "4px solid #10b981", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }}>
              <h4 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#065f46", marginBottom: "1rem", textTransform: "uppercase" }}>[NODE 04] FAIR PRICE AI LOGS</h4>
              {renderMarkdown(getRaw("fair_price_ai"))}
            </div>

            <div style={{ background: "#ffffff", padding: "1.5rem 2rem", borderRadius: "12px", border: "1px solid #e2e8f0", borderLeft: "4px solid #f59e0b", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }}>
              <h4 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#b45309", marginBottom: "1rem", textTransform: "uppercase" }}>[NODE 06] RA (REVERSE AUCTION) MONITOR LOGS</h4>
              {renderMarkdown(getRaw("ra_monitor"))}
            </div>

            <div style={{ background: "#1e293b", padding: "1.5rem 2rem", borderRadius: "12px", border: "1px solid #334155", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }}>
              <h4 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#fbbf24", marginBottom: "1rem", textTransform: "uppercase", display: "flex", alignItems: "center", gap: "0.5rem" }}>🏆 [NODE 02] BID EVALUATOR: FINAL DECISION MATRIX</h4>
              <div style={{ color: "white" }}>
                <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
                  table: ({node, ...props}) => <div style={{ overflowX: "auto", margin: "1rem 0" }}><table style={{ width: "100%", borderCollapse: "collapse", border: "1px solid #475569" }} {...props} /></div>,
                  th: ({node, ...props}) => <th style={{ background: "#334155", padding: "0.75rem 1rem", textAlign: "left", borderBottom: "2px solid #475569", color: "#f8fafc", fontWeight: 700 }} {...props} />,
                  td: ({node, ...props}) => <td style={{ padding: "0.75rem 1rem", borderBottom: "1px solid #334155", color: "#e2e8f0" }} {...props} />,
                  p: ({node, ...props}) => <p style={{ marginBottom: "1rem", color: "#cbd5e1" }} {...props} />,
                  strong: ({node, ...props}) => <strong style={{ color: "#ffffff", fontWeight: 700 }} {...props} />,
                }}>
                  {getRaw("bid_evaluator")}
                </ReactMarkdown>
              </div>
            </div>

            <div style={{ background: "#ffffff", padding: "1.5rem 2rem", borderRadius: "12px", border: "1px solid #10b981", borderLeft: "6px solid #10b981", boxShadow: "0 4px 12px rgba(16,185,129,0.15)" }}>
              <h4 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#065f46", marginBottom: "1rem", textTransform: "uppercase", display: "flex", alignItems: "center", gap: "0.5rem" }}>🔒 [NODE 07] AUDIT ENGINE: FINAL ISSUANCE</h4>
              {renderMarkdown(getRaw("audit_engine"))}
            </div>

          </div>
        );
      })()}

      """

with open("frontend/src/app/draft-report/page.tsx", "w") as f:
    f.write(before + new_ui + after)

