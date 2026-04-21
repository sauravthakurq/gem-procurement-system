"use client";
import React from 'react';
import { DashboardLayout } from '@/components/Sidebar';
import { Search, Plus, Filter, FileText, ChevronRight, CheckCircle2, Clock } from 'lucide-react';

export default function TendersPage() {
  const tenders = [
    { id: "1", number: "GEM/2026/B/8710294", title: "Supply and Installation of High-Performance Deep Learning Workstations", category: "Hardware Infrastructure", value: "₹4,50,00,000", status: "Active Bidding", date: "2026-04-20" },
    { id: "2", number: "GEM/2026/B/8710182", title: "Comprehensive Annual Maintenance Contract for Critical Cloud Infrastructure", category: "Cloud Services", value: "₹12,75,00,000", status: "Published", date: "2026-04-19" },
    { id: "3", number: "GEM/2026/B/8709950", title: "Procurement of Enterprise Data Security & Threat Protection Suite", category: "Cybersecurity", value: "₹8,90,00,000", status: "In Evaluation", date: "2026-04-15" },
    { id: "4", number: "GEM/2026/B/8709541", title: "Deployment of Automated Drone Surveillance Systems for Border Areas", category: "Defense Tech", value: "₹22,40,00,000", status: "Draft Phase", date: "2026-04-10" },
    { id: "5", number: "GEM/2026/B/8709200", title: "Smart City Traffic Analytics API Integration Project Phase II", category: "Software Development", value: "₹5,20,00,000", status: "Awarded", date: "2026-04-05" },
  ];

  return (
    <DashboardLayout>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2.5rem" }}>
        <div>
            <h2 style={{ fontSize: "1.85rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.75rem", letterSpacing: "-0.03em" }}>
            <FileText size={28} color="var(--text-main)" /> Procurement Tenders
            </h2>
            <p style={{ marginTop: "0.25rem", color: "var(--text-muted)", fontSize: "0.95rem" }}>Manage and oversee all active and historical government tender broadcasts.</p>
        </div>
        <button style={{ background: "var(--text-main)", color: "#ffffff", border: "none", padding: "0.85rem 1.5rem", borderRadius: "8px", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.95rem", boxShadow: "0 4px 12px rgba(0,0,0,0.1)", transition: "all 0.2s" }} onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'} onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}>
          <Plus size={18} /> Initiate Tender Draft
        </button>
      </div>

      <div className="glass-panel" style={{ padding: "0", overflow: "hidden" }}>
        <div style={{ padding: "1.5rem 2rem", borderBottom: "1px solid var(--border-subtle)", display: "flex", gap: "1rem", background: "rgba(255,255,255,0.02)" }}>
          <div style={{ display: "flex", alignItems: "center", background: "rgba(0,0,0,0.2)", border: "1px solid var(--border-subtle)", padding: "0.75rem 1rem", borderRadius: "8px", flex: 1 }}>
            <Search size={18} color="var(--text-muted)" style={{ marginRight: "0.75rem" }} />
            <input type="text" placeholder="Search by Tender ID, Title, or Category..." style={{ background: "transparent", border: "none", color: "var(--text-main)", outline: "none", width: "100%", fontSize: "0.95rem" }} />
          </div>
          <button style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.75rem 1.25rem", background: "transparent", border: "1px solid var(--border-subtle)", borderRadius: "8px", color: "var(--text-body)", cursor: "pointer", fontWeight: 500 }}>
            <Filter size={18} /> Filter Log
          </button>
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ background: "rgba(255,255,255,0.02)", borderBottom: "1px solid var(--border-subtle)" }}>
            <tr>
              <th style={{ textAlign: "left", padding: "1.25rem 2rem", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Tender Identifier</th>
              <th style={{ textAlign: "left", padding: "1.25rem 1rem", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Project Title</th>
              <th style={{ textAlign: "left", padding: "1.25rem 1rem", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Est. Value</th>
              <th style={{ textAlign: "left", padding: "1.25rem 1rem", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Phase</th>
              <th style={{ textAlign: "left", padding: "1.25rem 2rem" }}></th>
            </tr>
          </thead>
          <tbody>
            {tenders.map((tender, idx) => (
              <tr key={tender.id} style={{ borderBottom: idx === tenders.length - 1 ? "none" : "1px solid var(--border-subtle)", transition: "background 0.2s" }} onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'} onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}>
                <td style={{ padding: "1.25rem 2rem" }}>
                  <div style={{ fontWeight: 600, color: "var(--text-main)", letterSpacing: "0.02em", fontFamily: "monospace", fontSize: "0.95rem" }}>{tender.number}</div>
                  <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>Broadcast: {tender.date}</div>
                </td>
                <td style={{ padding: "1.25rem 1rem" }}>
                  <div style={{ fontWeight: 500, color: "var(--text-main)", fontSize: "0.95rem", lineHeight: "1.4", maxWidth: "400px" }}>{tender.title}</div>
                  <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>{tender.category}</div>
                </td>
                <td style={{ padding: "1.25rem 1rem", fontWeight: 600, color: "var(--text-main)" }}>{tender.value}</td>
                <td style={{ padding: "1.25rem 1rem" }}>
                  <span style={{ 
                    padding: "0.35rem 0.85rem", 
                    borderRadius: "20px", 
                    fontSize: "0.8rem", 
                    fontWeight: 600,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.35rem",
                    background: tender.status === 'Awarded' ? 'rgba(16, 185, 129, 0.15)' : 
                                tender.status === 'Active Bidding' ? 'rgba(59, 130, 246, 0.15)' : 
                                tender.status === 'Draft Phase' ? 'rgba(156, 163, 175, 0.1)' : 'rgba(245, 158, 11, 0.15)',
                    color: tender.status === 'Awarded' ? 'var(--status-success)' : 
                           tender.status === 'Active Bidding' ? '#60a5fa' : 
                           tender.status === 'Draft Phase' ? 'var(--text-muted)' : 'var(--gem-accent)'
                  }}>
                    {tender.status === 'Awarded' && <CheckCircle2 size={12} />}
                    {tender.status !== 'Awarded' && <Clock size={12} />}
                    {tender.status}
                  </span>
                </td>
                <td style={{ padding: "1.25rem 2rem", textAlign: "right" }}>
                  <button style={{ background: "transparent", border: "1px solid var(--border-subtle)", padding: "0.5rem", borderRadius: "6px", color: "var(--text-muted)", cursor: "pointer", transition: "all 0.2s" }} onMouseOver={(e) => {e.currentTarget.style.color = 'var(--text-main)'; e.currentTarget.style.borderColor = 'var(--text-main)';}} onMouseOut={(e) => {e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'var(--border-subtle)';}}>
                    <ChevronRight size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardLayout>
  );
}
