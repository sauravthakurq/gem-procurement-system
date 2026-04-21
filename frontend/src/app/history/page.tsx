"use client";
import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/Sidebar";
import { History, FileText, CheckCircle2, ShieldAlert, ChevronRight } from "lucide-react";
import Link from "next/link";

export default function HistoryPage() {
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    try {
      const savedHistory = JSON.parse(localStorage.getItem("gem_history") || "[]");
      setHistory(savedHistory);
    } catch (e) {
      console.error("Failed to load history", e);
    }
  }, []);

  const formatDate = (dateString: string) => {
    const d = new Date(dateString);
    return d.toLocaleString("en-IN", {
      day: "numeric", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    });
  };

  return (
    <DashboardLayout>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2.5rem" }}>
        <div>
            <h2 style={{ fontSize: "1.85rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.75rem", letterSpacing: "-0.03em" }}>
            <History size={28} color="var(--text-main)" /> Document History
            </h2>
            <p style={{ marginTop: "0.25rem", color: "var(--text-muted)", fontSize: "0.95rem" }}>Previously scanned documents and AI analysis logs.</p>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: "0", overflow: "hidden" }}>
        {history.length === 0 ? (
          <div style={{ padding: "4rem", textAlign: "center" }}>
            <FileText size={48} color="var(--border-subtle)" style={{ marginBottom: "1rem" }} />
            <h3 style={{ fontSize: "1.5rem", fontWeight: 600, color: "var(--text-main)" }}>No History Found</h3>
            <p style={{ color: "var(--text-muted)", marginTop: "0.5rem" }}>Upload and analyze a document to see it in your history.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {history.map((item, idx) => {
              const agents = item.data?.agents_analysis || {};
              const fraudScore = agents.fraud_detector?.score || 100;
              const isSafe = fraudScore > 70;

              return (
                <div key={idx} style={{ 
                  padding: "1.5rem 2rem", 
                  borderBottom: "1px solid var(--border-subtle)", 
                  display: "flex", 
                  alignItems: "center", 
                  justifyContent: "space-between",
                  transition: "background 0.2s"
                }}
                onMouseOver={e => e.currentTarget.style.background = "rgba(0,0,0,0.02)"}
                onMouseOut={e => e.currentTarget.style.background = "transparent"}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
                    <div style={{ 
                      width: "48px", height: "48px", 
                      borderRadius: "12px", 
                      background: isSafe ? "rgba(16, 185, 129, 0.1)" : "rgba(239, 68, 68, 0.1)",
                      color: isSafe ? "var(--status-success)" : "var(--status-danger)",
                      display: "flex", alignItems: "center", justifyContent: "center"
                    }}>
                      {isSafe ? <CheckCircle2 size={24} /> : <ShieldAlert size={24} />}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: "1.1rem", color: "var(--text-main)", marginBottom: "0.25rem" }}>
                        {item.id} - Procurement Document
                      </div>
                      <div style={{ color: "var(--text-muted)", fontSize: "0.9rem", display: "flex", gap: "1rem" }}>
                        <span>{formatDate(item.date)}</span>
                        <span>•</span>
                        <span>{isSafe ? "Clean Verification" : "Anomalies Detected"}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div style={{ display: "flex", gap: "2rem", alignItems: "center" }}>
                    <div style={{ textAlign: "right" }}>
                       <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", fontWeight: 600, marginBottom: "0.25rem" }}>Risk Score</div>
                       <div style={{ fontSize: "1.2rem", fontWeight: 700, color: isSafe ? "var(--status-success)" : "var(--status-danger)" }}>
                         {Math.round(100 - fraudScore)}%
                       </div>
                    </div>
                    <button 
                      onClick={() => {
                        sessionStorage.setItem("gem_analysis_result", JSON.stringify(item.data));
                        window.location.href = "/draft-report";
                      }}
                      style={{ 
                        display: "flex", alignItems: "center", gap: "0.5rem", 
                        padding: "0.75rem 1.25rem", borderRadius: "8px", 
                        background: "var(--text-main)", color: "var(--bg-primary)", 
                        border: "none", fontWeight: 600, cursor: "pointer" 
                      }}
                    >
                      View Report <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
