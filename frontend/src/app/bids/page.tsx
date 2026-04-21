"use client";
import React from 'react';
import { DashboardLayout } from '@/components/Sidebar';
import { Search, Filter, FileCheck2, Bot, ChevronRight, AlertTriangle, AlertCircle, CheckCircle } from 'lucide-react';

export default function BidsPage() {
  const bids = [
    { id: "1", number: "BID/2026/X1Y2Z3A4", tender: "Hardware Infrastructure", vendor: "Tata Consultancy Services Ltd", amount: "₹4,42,50,000", techScore: 95.0, finScore: 92.0, overall: 93.5, status: "Evaluated", flags: 0 },
    { id: "2", number: "BID/2026/B5C6D7E8", tender: "Hardware Infrastructure", vendor: "Wipro Enterprises Pvt Ltd", amount: "₹4,48,00,000", techScore: 91.0, finScore: 89.0, overall: 90.0, status: "Evaluated", flags: 0 },
    { id: "3", number: "BID/2026/F9G0H1I2", tender: "Cloud Services", vendor: "Bharat Electronics Limited", amount: "₹12,11,25,000", techScore: 98.5, finScore: 88.0, overall: 93.2, status: "Shortlisted", flags: 0 },
    { id: "4", number: "BID/2026/J3K4L5M6", tender: "Cloud Services", vendor: "Apex Technologies & Supply", amount: "₹8,90,00,000", techScore: 45.0, finScore: 99.0, overall: 72.0, status: "Rejected", flags: 3 },
  ];

  return (
    <DashboardLayout>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2.5rem" }}>
        <div>
            <h2 style={{ fontSize: "1.85rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.75rem", letterSpacing: "-0.03em" }}>
            <FileCheck2 size={28} color="var(--text-main)" /> Bid Management Pipeline
            </h2>
            <p style={{ marginTop: "0.25rem", color: "var(--text-muted)", fontSize: "0.95rem" }}>Manage tender submissions, analyze financial deltas, and oversee autonomous evaluation.</p>
        </div>
        <button style={{ background: "rgba(16, 185, 129, 0.15)", color: "var(--status-success)", border: "1px solid rgba(16, 185, 129, 0.3)", padding: "0.85rem 1.5rem", borderRadius: "8px", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.95rem", transition: "all 0.2s" }} onMouseOver={(e) => {e.currentTarget.style.background = "rgba(16, 185, 129, 0.25)"}} onMouseOut={(e) => {e.currentTarget.style.background = "rgba(16, 185, 129, 0.15)"}}>
          <Bot size={18} /> Initialize Autonomous Evaluation
        </button>
      </div>

      <div className="glass-panel" style={{ padding: "0", overflow: "hidden" }}>
        <div style={{ padding: "1.5rem 2rem", borderBottom: "1px solid var(--border-subtle)", display: "flex", gap: "1rem", background: "rgba(255,255,255,0.02)" }}>
          <div style={{ display: "flex", alignItems: "center", background: "rgba(0,0,0,0.2)", border: "1px solid var(--border-subtle)", padding: "0.75rem 1rem", borderRadius: "8px", flex: 1 }}>
            <Search size={18} color="var(--text-muted)" style={{ marginRight: "0.75rem" }} />
            <input type="text" placeholder="Search by Bid Reference Sequence..." style={{ background: "transparent", border: "none", color: "var(--text-main)", outline: "none", width: "100%", fontSize: "0.95rem" }} />
          </div>
          <button style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.75rem 1.25rem", background: "transparent", border: "1px solid var(--border-subtle)", borderRadius: "8px", color: "var(--text-body)", cursor: "pointer", fontWeight: 500 }}>
            <Filter size={18} /> Deep Filter
          </button>
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ background: "rgba(255,255,255,0.02)", borderBottom: "1px solid var(--border-subtle)" }}>
            <tr>
              <th style={{ textAlign: "left", padding: "1.25rem 2rem", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Audit Sequence</th>
              <th style={{ textAlign: "left", padding: "1.25rem 1rem", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Entity Reference</th>
              <th style={{ textAlign: "left", padding: "1.25rem 1rem", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Financial Quorum</th>
              <th style={{ textAlign: "left", padding: "1.25rem 1rem", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Model Consensus</th>
              <th style={{ textAlign: "left", padding: "1.25rem 2rem", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {bids.map((bid, idx) => (
              <tr key={bid.id} style={{ borderBottom: idx === bids.length - 1 ? "none" : "1px solid var(--border-subtle)", transition: "background 0.2s" }} onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'} onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}>
                <td style={{ padding: "1.25rem 2rem" }}>
                  <div style={{ fontWeight: 600, color: "var(--text-main)", letterSpacing: "0.02em", fontFamily: "monospace", fontSize: "0.95rem" }}>{bid.number}</div>
                  <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>{bid.tender}</div>
                </td>
                <td style={{ padding: "1.25rem 1rem", fontWeight: 500, color: "var(--text-main)", fontSize: "0.95rem" }}>
                  {bid.vendor}
                </td>
                <td style={{ padding: "1.25rem 1rem", fontWeight: 600, color: "var(--text-main)" }}>{bid.amount}</td>
                <td style={{ padding: "1.25rem 1rem" }}>
                  {bid.overall ? (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <span style={{ fontWeight: 700, color: bid.overall >= 90 ? "var(--status-success)" : bid.overall >= 75 ? "var(--gem-accent)" : "var(--status-danger)", fontSize: "1.05rem" }}>{bid.overall.toFixed(1)}</span>
                        <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>/ 100</span>
                    </div>
                  ) : (
                    <span style={{ color: "var(--text-muted)", fontSize: "0.85rem", fontStyle: "italic" }}>Pending Inference</span>
                  )}
                </td>
                <td style={{ padding: "1.25rem 2rem" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span style={{ 
                            padding: "0.35rem 0.85rem", 
                            borderRadius: "20px", 
                            fontSize: "0.8rem", 
                            fontWeight: 600,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.35rem",
                            background: bid.status === 'Evaluated' || bid.status === 'Shortlisted' ? 'rgba(16, 185, 129, 0.15)' : 
                                        bid.status === 'Rejected' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                            color: bid.status === 'Evaluated' || bid.status === 'Shortlisted' ? 'var(--status-success)' : 
                                bid.status === 'Rejected' ? 'var(--status-danger)' : 'var(--gem-accent)'
                        }}>
                            {bid.status === 'Evaluated' || bid.status === 'Shortlisted' ? <CheckCircle size={12} /> : bid.status === 'Rejected' ? <AlertCircle size={12} /> : <Bot size={12} />}
                            {bid.status}
                        </span>
                        
                        {bid.flags > 0 && (
                            <span style={{ color: "var(--status-danger)", display: "flex", alignItems: "center", gap: "0.25rem", fontSize: "0.8rem", fontWeight: 600, background: "rgba(239, 68, 68, 0.15)", padding: "0.25rem 0.5rem", borderRadius: "4px" }}>
                                <AlertTriangle size={14} /> {bid.flags} Anomalies
                            </span>
                        )}
                    </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}
