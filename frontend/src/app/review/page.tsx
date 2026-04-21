"use client";
import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/Sidebar";
import { Eye, ShieldAlert, BadgeInfo, FileText, CheckCircle2, XCircle, RotateCcw, AlertTriangle } from "lucide-react";

export default function ReviewPage() {
  const [queue, setQueue] = useState<any[]>([]);
  const [activeItem, setActiveItem] = useState<any>(null);

  useEffect(() => {
    try {
      const dataStr = sessionStorage.getItem("gem_analysis_result");
      if (dataStr) {
        const data = JSON.parse(dataStr);
        const agents = data.agents_analysis || {};
        const newQueue: any[] = [];
        let idCounter = 2442;

        // Check for fraud flags
        if (agents.fraud_detector?.flags?.length > 0) {
          agents.fraud_detector.flags.forEach((flag: any) => {
            newQueue.push({
              id: `REV-${idCounter++}`,
              vendor: "Auto-Detected Vendor",
              tender: "Current Uploaded Document",
              documentType: flag.type || "Fraud Alert",
              issue: flag.description || "Potential manipulation detected.",
              confidence: "88%",
              timestamp: "Just now",
              riskLevel: flag.severity || "High",
              details: flag.description || "Review required."
            });
          });
        }

        // Check for compliance violations
        if (agents.compliance_auditor?.violations?.length > 0) {
          agents.compliance_auditor.violations.forEach((vio: any) => {
            newQueue.push({
              id: `REV-${idCounter++}`,
              vendor: "Auto-Detected Vendor",
              tender: "Current Uploaded Document",
              documentType: "Compliance Violation",
              issue: vio.rule || "Hard filter failed.",
              confidence: "95%",
              timestamp: "Just now",
              riskLevel: "Critical",
              details: vio.remarks || "Mandatory compliance check failed."
            });
          });
        }

        // Check for RA anomalies
        if (agents.ra_monitor?.anomalies?.length > 0) {
          agents.ra_monitor.anomalies.forEach((ano: any) => {
            newQueue.push({
              id: `REV-${idCounter++}`,
              vendor: "Auto-Detected Vendor",
              tender: "Current Uploaded Document",
              documentType: "Auction Anomaly",
              issue: ano.type || "Suspicious bidding pattern.",
              confidence: "82%",
              timestamp: "Just now",
              riskLevel: "Medium",
              details: ano.description || "Review reverse auction logs."
            });
          });
        }

        setQueue(newQueue);
        if (newQueue.length > 0) {
          setActiveItem(newQueue[0]);
        }
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  return (
    <DashboardLayout>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2.5rem" }}>
        <div>
            <h2 style={{ fontSize: "1.85rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.75rem", letterSpacing: "-0.03em" }}>
            <Eye size={28} color="var(--text-main)" /> Officer Verification Protocol
            </h2>
            <p style={{ marginTop: "0.25rem", color: "var(--text-muted)", fontSize: "0.95rem" }}>Manual arbitration layer for low-confidence AI compliance inferences.</p>
        </div>
        <div style={{ background: "rgba(239, 68, 68, 0.1)", color: "var(--status-danger)", padding: "0.5rem 1rem", borderRadius: "8px", border: "1px solid rgba(239, 68, 68, 0.2)", display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 600, fontSize: "0.9rem" }}>
          <AlertTriangle size={16} /> {queue.length} Anomalies Require Arbitration
        </div>
      </div>

      {queue.length === 0 ? (
         <div style={{ padding: "4rem", textAlign: "center", background: "rgba(255,255,255,0.02)", borderRadius: "16px", border: "1px solid var(--border-subtle)" }}>
            <CheckCircle2 size={48} color="var(--status-success)" style={{ marginBottom: "1rem" }} />
            <h3 style={{ fontSize: "1.5rem", fontWeight: 600, color: "var(--text-main)" }}>No Anomalies Detected</h3>
            <p style={{ color: "var(--text-muted)", marginTop: "0.5rem" }}>The AI scan found zero critical issues requiring manual officer verification.</p>
         </div>
      ) : (
      <div style={{ display: "grid", gridTemplateColumns: "350px 1fr", gap: "2rem", alignItems: "start" }}>
        <div className="glass-panel" style={{ padding: "0", overflow: "hidden" }}>
            <div style={{ padding: "1.25rem", borderBottom: "1px solid var(--border-subtle)", background: "rgba(255,255,255,0.02)", fontWeight: 600 }}>Active Queue</div>
            
            {queue.map(item => (
                <div key={item.id} onClick={() => setActiveItem(item)} style={{ padding: "1.25rem", borderLeft: activeItem?.id === item.id ? "4px solid var(--gem-accent)" : "4px solid var(--status-danger)", background: activeItem?.id === item.id ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.03)", transition: "background 0.2s", cursor: "pointer" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                        <span style={{ fontWeight: 600, color: "var(--text-main)", fontSize: "0.95rem" }}>{item.id}</span>
                        <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{item.timestamp}</span>
                    </div>
                    <div style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginBottom: "0.5rem", fontWeight: 500 }}>{item.vendor}</div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--status-danger)", fontSize: "0.85rem", fontWeight: 500 }}>
                        <ShieldAlert size={14} /> {item.issue}
                    </div>
                </div>
            ))}
        </div>

        {activeItem && (
        <div className="glass-panel" style={{ padding: "2rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "2rem" }}>
                <div>
                    <h3 style={{ fontSize: "1.4rem", fontWeight: 700, color: "var(--text-main)", marginBottom: "0.5rem" }}>{activeItem.documentType} Analysis</h3>
                    <div style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>Cross-referencing {activeItem.vendor} for {activeItem.tender}</div>
                </div>
                <div style={{ background: "rgba(245, 158, 11, 0.15)", color: "var(--gem-accent)", padding: "0.5rem 1rem", borderRadius: "8px", fontWeight: 600, fontSize: "0.9rem" }}>
                    Neural Confidence: {activeItem.confidence}
                </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem", marginBottom: "2.5rem" }}>
                <div>
                    <h4 style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <FileText size={16} /> Extracted Context
                    </h4>
                    <div style={{ background: "rgba(0,0,0,0.2)", border: "1px solid var(--border-subtle)", borderRadius: "8px", padding: "1.25rem", color: "var(--text-body)", fontSize: "0.95rem", lineHeight: "1.6", fontFamily: "monospace", minHeight: "200px" }}>
                        Anomaly Type: {activeItem.documentType}<br/><br/>
                        Detected Issue: {activeItem.issue}<br/><br/>
                        Source: Automated Document Scan<br/>
                        Severity: {activeItem.riskLevel}
                    </div>
                </div>
                <div>
                    <h4 style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <BadgeInfo size={16} /> Autonomous Engine Report
                    </h4>
                    <div style={{ background: "rgba(239, 68, 68, 0.05)", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: "8px", padding: "1.25rem", color: "var(--text-body)", fontSize: "0.95rem", lineHeight: "1.6", minHeight: "200px" }}>
                        <div style={{ color: "var(--status-danger)", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
                            <AlertTriangle size={16} /> Critical Verification Required
                        </div>
                        {activeItem.details} Officer authorization is required to establish cryptographic denial.
                    </div>
                </div>
            </div>

            <div style={{ display: "flex", gap: "1rem", borderTop: "1px solid var(--border-subtle)", paddingTop: "2rem" }}>
                <button style={{ flex: 1, padding: "1rem", borderRadius: "8px", background: "rgba(16, 185, 129, 0.15)", color: "var(--status-success)", border: "1px solid rgba(16, 185, 129, 0.3)", display: "flex", justifyContent: "center", alignItems: "center", gap: "0.5rem", fontWeight: 600, fontSize: "0.95rem", cursor: "pointer", transition: "all 0.2s" }} onClick={() => setQueue(queue.filter(q => q.id !== activeItem.id))}>
                    <CheckCircle2 size={18} /> Authorize Override
                </button>
                <button style={{ flex: 1, padding: "1rem", borderRadius: "8px", background: "var(--status-danger)", color: "white", border: "none", display: "flex", justifyContent: "center", alignItems: "center", gap: "0.5rem", fontWeight: 600, fontSize: "0.95rem", cursor: "pointer", transition: "all 0.2s", opacity: 0.9 }} onClick={() => setQueue(queue.filter(q => q.id !== activeItem.id))}>
                    <XCircle size={18} /> Confirm Deletion & Reject
                </button>
            </div>
        </div>
        )}
      </div>
      )}
    </DashboardLayout>
  );
}
