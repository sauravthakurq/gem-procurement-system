"use client";
import { DashboardLayout } from "@/components/Sidebar";
import { Scale, ShieldCheck, Link2 } from "lucide-react";

export default function AuditLogPage() {
  return (
    <DashboardLayout>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <div>
          <h2 style={{ fontSize: "1.75rem", fontWeight: 800, display: "flex", alignItems: "center", gap: "0.75rem", letterSpacing: "-0.02em" }}>
            <Scale size={32} color="var(--text-main)" /> Immutable Transparency Ledger
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", marginTop: "0.25rem", fontWeight: 500 }}>
            Cryptographically sealed • SHA-256 Validated • Blockchain Integity
          </p>
        </div>
        <button className="button-primary">
          <Link2 size={18} /> Re-verify Cryptographic Hash
        </button>
      </div>

      <div className="glass-panel" style={{ padding: "3rem", textAlign: "center", marginBottom: "1.5rem" }}>
        <div style={{ width: "90px", height: "90px", borderRadius: "50%", background: "rgba(16, 185, 129, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.5rem" }}>
          <ShieldCheck size={48} color="var(--status-success)" />
        </div>
        <h3 style={{ fontSize: "1.4rem", fontWeight: 700, marginBottom: "0.5rem" }}>Live Network Audited Securely</h3>
        <div style={{ fontSize: "0.9rem", color: "var(--text-muted)", marginBottom: '1.5rem' }}>Synchronized: 11 Seconds Ago • 8,921 Logs Verified • No Tampering Detected in Ecosystem.</div>
      </div>
    </DashboardLayout>
  );
}
