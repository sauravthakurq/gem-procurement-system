"use client";
import React from 'react';
import { DashboardLayout } from '@/components/Sidebar';
import { Search, Filter, Users, ShieldAlert, ShieldCheck, ExternalLink, Activity } from 'lucide-react';

export default function VendorsPage() {
  const vendors = [
    { id: "1", name: "Tata Consultancy Services Ltd", gst: "27AAACT2727Q1ZT", region: "Maharashtra", compliance: 99.8, turnover: "₹2,25,458 Cr", blacklisted: false, risk: "Low" },
    { id: "2", name: "Bharat Electronics Limited", gst: "29AAACB4146P1Z8", region: "Karnataka", compliance: 99.5, turnover: "₹17,734 Cr", blacklisted: false, risk: "Low" },
    { id: "3", name: "Larsen & Toubro Tech", gst: "27AAACV9022G1Z0", region: "Maharashtra", compliance: 98.2, turnover: "₹82,100 Cr", blacklisted: false, risk: "Low" },
    { id: "4", name: "Apex Technologies & Supply", gst: "07BZPPM8892H1ZV", region: "Delhi", compliance: 42.1, turnover: "₹1.2 Cr", blacklisted: true, risk: "Critical" },
    { id: "5", name: "Wipro Enterprises Pvt Ltd", gst: "29AAACW6824G1Z5", region: "Karnataka", compliance: 99.1, turnover: "₹91,000 Cr", blacklisted: false, risk: "Low" },
  ];

  return (
    <DashboardLayout>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2.5rem" }}>
        <div>
            <h2 style={{ fontSize: "1.85rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.75rem", letterSpacing: "-0.03em" }}>
            <Users size={28} color="var(--text-main)" /> Enrolled Entities
            </h2>
            <p style={{ marginTop: "0.25rem", color: "var(--text-muted)", fontSize: "0.95rem" }}>Real-time intelligence and compliance scores for registered defense & enterprise vendors.</p>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: "0", overflow: "hidden" }}>
        <div style={{ padding: "1.5rem 2rem", borderBottom: "1px solid var(--border-subtle)", display: "flex", gap: "1rem", background: "rgba(255,255,255,0.02)" }}>
          <div style={{ display: "flex", alignItems: "center", background: "rgba(0,0,0,0.2)", border: "1px solid var(--border-subtle)", padding: "0.75rem 1rem", borderRadius: "8px", flex: 1 }}>
            <Search size={18} color="var(--text-muted)" style={{ marginRight: "0.75rem" }} />
            <input type="text" placeholder="Search Registry by Entity Name, GSTIN, or Pan..." style={{ background: "transparent", border: "none", color: "var(--text-main)", outline: "none", width: "100%", fontSize: "0.95rem" }} />
          </div>
          <button style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.75rem 1.25rem", background: "transparent", border: "1px solid var(--border-subtle)", borderRadius: "8px", color: "var(--text-body)", cursor: "pointer", fontWeight: 500 }}>
            <Filter size={18} /> Compliance Filter
          </button>
        </div>

        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ background: "rgba(255,255,255,0.02)", borderBottom: "1px solid var(--border-subtle)" }}>
            <tr>
              <th style={{ textAlign: "left", padding: "1.25rem 2rem", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Entity Profile</th>
              <th style={{ textAlign: "left", padding: "1.25rem 1rem", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>GSTIN & Domicile</th>
              <th style={{ textAlign: "left", padding: "1.25rem 1rem", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Fiscal Volume</th>
              <th style={{ textAlign: "left", padding: "1.25rem 1rem", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>Integrity Score</th>
              <th style={{ textAlign: "left", padding: "1.25rem 2rem" }}></th>
            </tr>
          </thead>
          <tbody>
            {vendors.map((vendor, idx) => (
              <tr key={vendor.id} style={{ borderBottom: idx === vendors.length - 1 ? "none" : "1px solid var(--border-subtle)", transition: "background 0.2s" }} onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'} onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}>
                <td style={{ padding: "1.25rem 2rem" }}>
                  <div style={{ fontWeight: 600, color: "var(--text-main)", fontSize: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    {vendor.blacklisted ? <ShieldAlert size={16} color="var(--status-danger)" /> : <ShieldCheck size={16} color="var(--status-success)" />}
                    {vendor.name}
                  </div>
                  <div style={{ fontSize: "0.85rem", color: vendor.blacklisted ? "var(--status-danger)" : "var(--text-muted)", marginTop: "0.35rem", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                    <Activity size={12} /> Model Risk Profiling: {vendor.risk}
                  </div>
                </td>
                <td style={{ padding: "1.25rem 1rem" }}>
                    <div style={{ fontFamily: "monospace", color: "var(--text-main)", fontSize: "0.95rem" }}>{vendor.gst}</div>
                    <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>{vendor.region}</div>
                </td>
                <td style={{ padding: "1.25rem 1rem", fontWeight: 600, color: "var(--text-main)" }}>
                    {vendor.turnover}
                </td>
                <td style={{ padding: "1.25rem 1rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <div style={{ flex: 1, height: "6px", background: "rgba(255,255,255,0.1)", borderRadius: "3px", overflow: "hidden", width: "80px" }}>
                        <div style={{ height: "100%", width: `${vendor.compliance}%`, background: vendor.compliance > 80 ? "var(--status-success)" : "var(--status-danger)", borderRadius: "3px" }} />
                    </div>
                    <span style={{ fontWeight: 600, fontSize: "0.9rem", color: vendor.compliance > 80 ? "var(--status-success)" : "var(--status-danger)" }}>{vendor.compliance}%</span>
                  </div>
                </td>
                <td style={{ padding: "1.25rem 2rem", textAlign: "right" }}>
                <button style={{ background: "transparent", border: "1px solid var(--border-subtle)", padding: "0.5rem 1rem", borderRadius: "6px", color: "var(--text-muted)", cursor: "pointer", transition: "all 0.2s", display: "flex", alignItems: "center", gap: "0.35rem", fontSize: "0.85rem", fontWeight: 600 }} onMouseOver={(e) => {e.currentTarget.style.color = 'var(--text-main)'; e.currentTarget.style.borderColor = 'var(--text-main)';}} onMouseOut={(e) => {e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'var(--border-subtle)';}}>
                    View Intel <ExternalLink size={14} />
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
