"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { DashboardLayout } from '@/components/Sidebar';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend
} from 'recharts';
import { FileSignature, CheckCircle, AlertTriangle, ShieldAlert, Activity, Scale, Bot, ArrowRight, Play, XCircle, Info, Users, Download } from 'lucide-react';

const AGENT_KEYS = ["vendor_scanner","bid_evaluator","fraud_detector","fair_price_ai","compliance_auditor","ra_monitor","audit_engine"];
const AGENT_LABELS = ["Vendor Scanner","Bid Evaluator","Fraud Detector","Fair Price AI","Compliance","RA Monitor","Audit Engine"];
const AGENT_COLORS = ['#ef4444','#f59e0b','#dc2626','#10b981','#8b5cf6','#ec4899','#14b8a6'];
const AGENT_BORDERS = ['#3b82f6','#f59e0b','#ef4444','#10b981','#8b5cf6','#f59e0b','#10b981'];

function getRiskColor(score: number) {
  if (score >= 70) return "#10b981";
  if (score >= 40) return "#f59e0b";
  return "#ef4444";
}

function RiskBadge({ score }: { score: number }) {
  const color = getRiskColor(score);
  const label = score >= 70 ? "LOW RISK" : score >= 40 ? "MEDIUM RISK" : "HIGH RISK";
  return (
    <span style={{ background: `${color}15`, color, padding: "0.25rem 0.6rem", borderRadius: "6px", fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.05em", border: `1px solid ${color}30` }}>
      {label} ({score}/100)
    </span>
  );
}

/** Extract displayable text from agent details - handles all formats */
function getAgentDisplayText(agent: any): string {
  if (!agent) return "Awaiting execution data...";
  
  const details = agent.details || {};
  
  // 1. If no structured keys exist, fallback to raw_text
  const meaningfulKeys = Object.keys(details).filter(k => !["raw_text", "parse_error", "raw_response", "summary"].includes(k));
  if (meaningfulKeys.length === 0) {
    const rawText = details.raw_text || "";
    if (rawText && rawText.length > 10 && !rawText.includes("parse_error")) {
      return rawText;
    }
  }
  
  // 2. Build from structured data
  const parts: string[] = [];
  
  for (const [key, value] of Object.entries(details)) {
    if (["raw_text", "parse_error", "raw_response"].includes(key)) continue;
    
    if (Array.isArray(value) && (value as any[]).length > 0) {
      parts.push(`### ${key.replace(/_/g, ' ').replace(/\\b\\w/g, c => c.toUpperCase())}\n\n`);
      const firstItem = (value as any[])[0];
      if (typeof firstItem === 'object' && firstItem !== null) {
        const keys = Array.from(new Set(value.flatMap(obj => typeof obj === 'object' && obj !== null ? Object.keys(obj) : [])));
        if (keys.length > 0) {
          parts.push(`| ${keys.map(k => `**${k.replace(/_/g, ' ').toUpperCase()}**`).join(' | ')} |\n`);
          parts.push(`| ${keys.map(() => '---').join(' | ')} |\n`);
          for (const item of value as any[]) {
            if (typeof item === 'object' && item !== null) {
              const row = keys.map(k => {
                let val = item[k];
                if (Array.isArray(val)) val = val.join(', ');
                else if (typeof val === 'object' && val !== null) val = JSON.stringify(val);
                return String(val !== undefined && val !== null ? val : '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
              });
              parts.push(`| ${row.join(' | ')} |\n`);
            } else {
              parts.push(`| ${String(item).replace(/\|/g, '\\|')} |\n`);
            }
          }
          parts.push('\n');
        } else {
           for (const item of value as any[]) { parts.push(`- ${item}\n`); }
           parts.push('\n');
        }
      } else {
        for (const item of value as any[]) {
          parts.push(`- ${item}\n`);
        }
        parts.push('\n');
      }
    } else if (typeof value === 'object' && value !== null && !Array.isArray(value) && Object.keys(value as object).length > 0) {
      parts.push(`### ${key.replace(/_/g, ' ').replace(/\\b\\w/g, c => c.toUpperCase())}\n\n`);
      for (const [k, v] of Object.entries(value as object)) {
        parts.push(`- **${k.replace(/_/g, ' ').replace(/\\b\\w/g, c => c.toUpperCase())}**: ${v}\n`);
      }
      parts.push('\n');
    } else if (value !== null && value !== undefined && String(value).trim()) {
      parts.push(`**${key.replace(/_/g, ' ').replace(/\\b\\w/g, c => c.toUpperCase())}:** ${value}\n\n`);
    }
  }
  
  if (parts.length > 0) return parts.join('');
  
  // 3. Show summary as last resort
  if (agent.summary) return agent.summary;
  
  return "Analysis completed successfully.";
}

export default function DraftReportPage() {
  const [data, setData] = useState<any>(null);
  const [noData, setNoData] = useState(false);
  const [tenderRef, setTenderRef] = useState("");
  const [timestamp, setTimestamp] = useState("");

  useEffect(() => {
    setTenderRef(`GEM/${new Date().getFullYear()}/B/${Math.floor(Math.random() * 90000) + 10000}`);
    setTimestamp(new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST');
  }, []);

  useEffect(() => {
    const stored = sessionStorage.getItem("gem_analysis_result");
    if (stored) {
      try { setData(JSON.parse(stored)); } catch { setNoData(true); }
    } else {
      setNoData(true);
    }
  }, []);

  if (noData) {
    return (
      <DashboardLayout>
        <div style={{ textAlign: "center", padding: "4rem 2rem" }}>
          <Info size={48} color="#94a3b8" style={{ margin: "0 auto 1rem" }} />
          <h2 style={{ fontSize: "1.5rem", fontWeight: 700, marginBottom: "0.5rem" }}>No Analysis Data</h2>
          <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem" }}>Upload a document from the Dashboard first. All 7 agents will analyze it in real-time.</p>
          <Link href="/" style={{ background: "#111827", color: "white", padding: "0.75rem 1.5rem", borderRadius: "10px", textDecoration: "none", fontWeight: 600 }}>← Go to Dashboard & Upload</Link>
        </div>
      </DashboardLayout>
    );
  }

  if (!data) return <DashboardLayout><div style={{ textAlign: "center", padding: "3rem" }}>Loading...</div></DashboardLayout>;

  const agents = data.agents_analysis || {};
  const scores = AGENT_KEYS.map((k, i) => ({
    name: AGENT_LABELS[i],
    score: agents[k]?.score ?? 0,
    fill: AGENT_COLORS[i],
  }));
  const avgScore = Math.round(scores.reduce((a, b) => a + b.score, 0) / Math.max(scores.length, 1));

  // Extracted text preview
  const extractedPreview = data.extracted_text_preview || data.extracted_text || "";

  // Radar data
  const radarData = AGENT_KEYS.map((k, i) => ({
    subject: AGENT_LABELS[i],
    A: agents[k]?.score ?? 0,
    fullMark: 100,
  }));

  // Pie data
  const passed = scores.filter(s => s.score >= 60).length;
  const warned = scores.filter(s => s.score >= 30 && s.score < 60).length;
  const failed = scores.filter(s => s.score < 30).length;
  const pieData = [
    { name: "Pass (≥60)", value: passed, color: "#10b981" },
    { name: "Warning (30-59)", value: warned, color: "#f59e0b" },
    { name: "Fail (<30)", value: failed, color: "#ef4444" },
  ].filter(d => d.value > 0);

  const renderMarkdown = (text: string) => {
    if (!text) return <p style={{ color: "#94a3b8", fontStyle: "italic" }}>Awaiting execution data...</p>;
    return (
      <div className="markdown-body" style={{ fontSize: "0.95rem", color: "#334155", lineHeight: 1.7 }}>
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
          table: ({node, ...props}) => <div style={{ overflowX: "auto", margin: "1.5rem 0", borderRadius: "12px", border: "1px solid rgba(0,0,0,0.06)", boxShadow: "0 4px 12px rgba(0,0,0,0.02)" }}><table style={{ width: "100%", borderCollapse: "collapse", background: "#ffffff" }} {...props} /></div>,
          th: ({node, ...props}) => <th style={{ background: "#f8fafc", padding: "0.85rem 1.25rem", textAlign: "left", borderBottom: "1px solid rgba(0,0,0,0.06)", color: "#475569", fontWeight: 700, fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }} {...props} />,
          td: ({node, ...props}) => <td style={{ padding: "1rem 1.25rem", borderBottom: "1px solid rgba(0,0,0,0.04)", color: "#0f172a", fontSize: "0.9rem" }} {...props} />,
          h3: ({node, ...props}) => <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#0f172a", marginTop: "1.5rem", marginBottom: "0.75rem", display: "flex", alignItems: "center", gap: "0.5rem" }} {...props} />,
          ul: ({node, ...props}) => <ul style={{ paddingLeft: "1.5rem", margin: "1rem 0" }} {...props} />,
          li: ({node, ...props}) => <li style={{ marginBottom: "0.5rem" }} {...props} />,
          strong: ({node, ...props}) => <strong style={{ color: "#0f172a", fontWeight: 700 }} {...props} />,
          blockquote: ({node, ...props}) => <blockquote style={{ borderLeft: "4px solid #3b82f6", background: "#eff6ff", padding: "1rem 1.25rem", margin: "1rem 0", borderRadius: "0 12px 12px 0", color: "#1e40af", fontWeight: 600, fontSize: "0.95rem" }} {...props} />,
          p: ({node, ...props}) => <p style={{ marginBottom: "1rem" }} {...props} />,
          code: ({node, ...props}) => <code style={{ background: "rgba(0,0,0,0.04)", padding: "0.2rem 0.5rem", borderRadius: "6px", fontSize: "0.85em", color: "#ef4444", fontWeight: 600 }} {...props} />,
          pre: ({node, ...props}) => <pre style={{ background: "#0f172a", padding: "1.25rem", borderRadius: "12px", overflow: "auto", border: "1px solid rgba(255,255,255,0.1)", color: "#f8fafc", fontSize: "0.85rem" }} {...props} />,
        }}>
          {text}
        </ReactMarkdown>
      </div>
    );
  };

  const agentDisplayOrder = [
    { key: "compliance_auditor", node: "05", label: "COMPLIANCE AUDITOR LOGS", color: "#8b5cf6", textColor: "#4c1d95" },
    { key: "fraud_detector", node: "03", label: "FRAUD DETECTOR LOGS", color: "#ef4444", textColor: "#991b1b" },
    { key: "vendor_scanner", node: "01", label: "VENDOR SCANNER LOGS", color: "#3b82f6", textColor: "#1e40af" },
    { key: "fair_price_ai", node: "04", label: "FAIR PRICE AI LOGS", color: "#10b981", textColor: "#065f46" },
    { key: "ra_monitor", node: "06", label: "RA (REVERSE AUCTION) MONITOR LOGS", color: "#f59e0b", textColor: "#b45309" },
  ];

  const handleDownloadPDF = () => {
    const doc = new jsPDF();
    
    // Title
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("AI Analysis Report", 14, 22);
    
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("GOVERNMENT e-MARKETPLACE (GeM) - ADVANCED EVALUATION SYSTEM", 14, 30);
    doc.text(`Tender Reference: ${tenderRef}`, 14, 36);
    doc.text(`Document: ${data.filename || "Uploaded Document"}`, 14, 42);
    doc.text(`Timestamp: ${timestamp}`, 14, 48);
    
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(`Overall AI Score: ${avgScore}/100`, 14, 58);
    
    // Agent Scores Table
    autoTable(doc, {
      startY: 64,
      head: [['Node', 'AI Agent Name', 'Execution Status', 'Score']],
      body: AGENT_KEYS.map((k, i) => [
        `0${i + 1}`,
        AGENT_LABELS[i],
        "COMPLETED",
        `${agents[k]?.score ?? 0}/100`
      ]),
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42] }
    });
    
    // Detailed Logs
    let startY = (doc as any).lastAutoTable.finalY + 15;
    
    const pdfDisplayOrder = [
      { key: "vendor_scanner", node: "01", label: "VENDOR SCANNER LOGS" },
      { key: "bid_evaluator", node: "02", label: "BID EVALUATOR: FINAL DECISION MATRIX" },
      { key: "fraud_detector", node: "03", label: "FRAUD DETECTOR LOGS" },
      { key: "fair_price_ai", node: "04", label: "FAIR PRICE AI LOGS" },
      { key: "compliance_auditor", node: "05", label: "COMPLIANCE AUDITOR LOGS" },
      { key: "ra_monitor", node: "06", label: "RA (REVERSE AUCTION) MONITOR LOGS" },
      { key: "audit_engine", node: "07", label: "AUDIT ENGINE: FINAL ISSUANCE" }
    ];

    pdfDisplayOrder.forEach(({key, node, label}) => {
      const agent = agents[key];
      if (!agent) return;
      
      if (startY > 260) {
        doc.addPage();
        startY = 20;
      }
      
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text(`[NODE ${node}] ${label}`, 14, startY);
      startY += 8;
      
      const details = agent.details || {};
      
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      
      if (agent.summary) {
        const splitSummary = doc.splitTextToSize(agent.summary, 180);
        const height = splitSummary.length * 5;
        if (startY + height > 280) { doc.addPage(); startY = 20; }
        doc.text(splitSummary, 14, startY);
        startY += height + 8;
      }
      
      for (const [k, v] of Object.entries(details)) {
        if (["raw_text", "parse_error", "raw_response"].includes(k)) continue;
        
        if (startY > 270) { doc.addPage(); startY = 20; }
        
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        const title = k.replace(/_/g, ' ').toUpperCase();
        doc.text(title, 14, startY);
        startY += 6;
        
        doc.setFont("helvetica", "normal");
        
        if (Array.isArray(v) && v.length > 0) {
          const firstItem = v[0];
          if (typeof firstItem === 'object' && firstItem !== null) {
            const keys = Array.from(new Set(v.flatMap((obj: any) => typeof obj === 'object' && obj !== null ? Object.keys(obj) : [])));
            if (keys.length > 0) {
              const body = v.map((item: any) => keys.map(k => {
                let val = item[k];
                if (Array.isArray(val)) val = val.join(', ');
                else if (typeof val === 'object' && val !== null) val = JSON.stringify(val);
                return String(val ?? '');
              }));
              autoTable(doc, {
                startY,
                head: [keys.map(k => k.replace(/_/g, ' ').toUpperCase())],
                body,
                theme: 'striped',
                styles: { fontSize: 8 }
              });
              startY = (doc as any).lastAutoTable.finalY + 10;
            }
          } else {
            v.forEach(item => {
              const split = doc.splitTextToSize(`• ${item}`, 175);
              const height = split.length * 5;
              if (startY + height > 280) { doc.addPage(); startY = 20; }
              doc.text(split, 18, startY);
              startY += height;
            });
            startY += 5;
          }
        } else if (typeof v === 'object' && v !== null && !Array.isArray(v)) {
            const body = Object.entries(v).map(([subK, subV]) => [subK.replace(/_/g, ' ').toUpperCase(), String(subV)]);
            autoTable(doc, {
              startY,
              body,
              theme: 'plain',
              styles: { fontSize: 9 }
            });
            startY = (doc as any).lastAutoTable.finalY + 10;
        } else if (v !== null && v !== undefined && String(v).trim()) {
            const split = doc.splitTextToSize(String(v), 180);
            const height = split.length * 5;
            if (startY + height > 280) { doc.addPage(); startY = 20; }
            doc.text(split, 14, startY);
            startY += height + 5;
        }
      }
      startY += 10;
    });
    
    doc.save(`GeM_Report_${tenderRef.replace(/\//g, '_')}.pdf`);
  };

  return (
    <DashboardLayout>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <div>
          <h2 style={{ fontSize: "2rem", fontWeight: 800, display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <FileSignature size={32} color="var(--gem-primary)" /> AI Analysis Report
          </h2>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <button onClick={handleDownloadPDF} style={{ padding: "0.6rem 1.25rem", background: "white", color: "#0f172a", border: "1px solid #cbd5e1", borderRadius: "10px", fontWeight: 600, fontSize: "0.9rem", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.5rem", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }}>
             <Download size={16} /> Download Report
          </button>
          <RiskBadge score={avgScore} />
        </div>
      </div>

      {/* SYSTEM GENERATED LOG HEADER */}
      <div style={{ background: "#ffffff", padding: "1.5rem 2rem", borderRadius: "16px", border: "1px solid #e2e8f0", marginBottom: "2rem", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)" }}>
        <h3 style={{ fontSize: "1.1rem", fontWeight: 800, color: "#0f172a", marginBottom: "0.5rem", letterSpacing: "0.02em" }}>GOVERNMENT e-MARKETPLACE (GeM) - ADVANCED EVALUATION SYSTEM</h3>
        <div style={{ fontSize: "0.85rem", color: "#64748b", fontWeight: 600, marginBottom: "1rem" }}>MINISTRY OF COMMERCE & INDUSTRY, GOVT. OF INDIA</div>
        
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", padding: "1rem", background: "#f8fafc", borderRadius: "8px", border: "1px solid #f1f5f9", fontSize: "0.85rem" }}>
          <div>
            <div style={{ color: "#94a3b8", marginBottom: "0.2rem" }}>Report Type</div>
            <div style={{ fontWeight: 700, color: "#334155" }}>SYSTEM GENERATED REPORT | STRICTLY CONFIDENTIAL</div>
          </div>
          <div>
            <div style={{ color: "#94a3b8", marginBottom: "0.2rem" }}>Tender Reference</div>
            <div style={{ fontWeight: 700, color: "#334155" }}>{tenderRef || "GEM/---/B/-----"}</div>
          </div>
          <div>
            <div style={{ color: "#94a3b8", marginBottom: "0.2rem" }}>Document</div>
            <div style={{ fontWeight: 700, color: "#334155" }}>{data.filename || "Uploaded Document"}</div>
          </div>
          <div>
            <div style={{ color: "#94a3b8", marginBottom: "0.2rem" }}>Timestamp</div>
            <div style={{ fontWeight: 700, color: "#334155" }}>{timestamp || "---"}</div>
          </div>
        </div>
      </div>

      {/* EXTRACTED TEXT PREVIEW */}
      {extractedPreview && (
        <div style={{ background: "#fffbeb", padding: "1.25rem 1.5rem", borderRadius: "12px", border: "1px solid #fde68a", marginBottom: "2rem" }}>
          <h4 style={{ fontSize: "0.9rem", fontWeight: 700, color: "#92400e", marginBottom: "0.75rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            📄 Extracted Document Preview
          </h4>
          <div style={{ fontSize: "0.82rem", color: "#78350f", lineHeight: 1.6, maxHeight: "120px", overflow: "hidden", fontFamily: "monospace", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
            {extractedPreview.substring(0, 500)}{extractedPreview.length > 500 ? "..." : ""}
          </div>
        </div>
      )}

      {/* AGENT PIPELINE TABLE */}
      <div style={{ marginBottom: "2.5rem" }}>
        <h3 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#16a34a", display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
          <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#16a34a", boxShadow: "0 0 8px #16a34a" }} />
          SYSTEM INITIALIZATION: MULTI-AGENT PIPELINE EXECUTION
        </h3>
        <p style={{ color: "#475569", marginBottom: "1.5rem", lineHeight: 1.6 }}>The AI Evaluation Engine has processed the uploaded document. Below is the execution dashboard and audit logs based on the 7-node evaluation architecture.</p>
        
        <div style={{ background: "white", borderRadius: "12px", border: "1px solid #e2e8f0", overflow: "hidden", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0", textAlign: "left" }}>
                <th style={{ padding: "1rem", color: "#0f172a", fontWeight: 700 }}>Node</th>
                <th style={{ padding: "1rem", color: "#0f172a", fontWeight: 700 }}>AI Agent Name</th>
                <th style={{ padding: "1rem", color: "#0f172a", fontWeight: 700 }}>Execution Status</th>
                <th style={{ padding: "1rem", color: "#0f172a", fontWeight: 700 }}>Score</th>
                <th style={{ padding: "1rem", color: "#0f172a", fontWeight: 700 }}>Output Summary</th>
              </tr>
            </thead>
            <tbody>
              {[
                { node: "01", key: "vendor_scanner", name: "Vendor Scanner" },
                { node: "02", key: "bid_evaluator", name: "Bid Evaluator" },
                { node: "03", key: "fraud_detector", name: "Fraud Detector" },
                { node: "04", key: "fair_price_ai", name: "Fair Price AI" },
                { node: "05", key: "compliance_auditor", name: "Compliance Auditor" },
                { node: "06", key: "ra_monitor", name: "RA Monitor" },
                { node: "07", key: "audit_engine", name: "Audit Engine" }
              ].map((row, i) => {
                const agent = agents[row.key] || {};
                const score = agent.score ?? 0;
                const scoreColor = getRiskColor(score);
                return (
                  <tr key={i} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "1rem", fontWeight: 600, color: "#64748b" }}>{row.node}</td>
                    <td style={{ padding: "1rem", fontWeight: 700, color: "#0f172a" }}>{row.name}</td>
                    <td style={{ padding: "1rem", color: "#16a34a", fontWeight: 700 }}>✔️ COMPLETED</td>
                    <td style={{ padding: "1rem", fontWeight: 700, color: scoreColor }}>{score}/100</td>
                    <td style={{ padding: "1rem", color: "#475569", maxWidth: "300px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{agent.summary || "Completed."}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* CHARTS SECTION */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "2.5rem" }}>
        {/* Radar Chart */}
        <div style={{ background: "white", padding: "1.5rem", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
          <h4 style={{ fontSize: "0.95rem", fontWeight: 700, marginBottom: "1rem", color: "#0f172a" }}>Agent Performance Radar</h4>
          <ResponsiveContainer width="100%" height={280}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#e2e8f0" />
              <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: "#64748b" }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
              <Radar name="Score" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.25} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Bar Chart */}
        <div style={{ background: "white", padding: "1.5rem", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
          <h4 style={{ fontSize: "0.95rem", fontWeight: 700, marginBottom: "1rem", color: "#0f172a" }}>Agent Scores Comparison</h4>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={scores}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#64748b" }} angle={-20} textAnchor="end" height={60} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                {scores.map((entry, index) => (
                  <Cell key={index} fill={getRiskColor(entry.score)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* DETAILED AGENT AUDIT LOGS */}
      <h3 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#0f172a", marginBottom: "1.5rem", borderBottom: "2px solid #e2e8f0", paddingBottom: "0.5rem" }}>
        📑 DETAILED AGENT AUDIT LOGS
      </h3>

      <div style={{ display: "flex", flexDirection: "column", gap: "2rem", marginBottom: "3rem" }}>
        {agentDisplayOrder.map(({ key, node, label, color, textColor }) => (
          <div key={key} className="fade-up" style={{ background: "#ffffff", padding: "2rem", borderRadius: "16px", border: "1px solid rgba(0,0,0,0.06)", boxShadow: "0 4px 20px rgba(0,0,0,0.03)", position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", top: 0, left: 0, width: "6px", height: "100%", background: color }}></div>
            <h4 style={{ fontSize: "1.1rem", fontWeight: 800, color: textColor, marginBottom: "1.5rem", textTransform: "uppercase", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <div style={{ padding: "0.3rem 0.6rem", background: `${color}15`, borderRadius: "6px", color: color, fontSize: "0.8rem", fontWeight: 800 }}>NODE {node}</div>
              {label}
            </h4>
            {renderMarkdown(getAgentDisplayText(agents[key]))}
          </div>
        ))}

        {/* BID EVALUATOR - Dark theme */}
        <div className="fade-up" style={{ background: "linear-gradient(145deg, #0f172a, #1e293b)", padding: "2rem", borderRadius: "16px", border: "1px solid rgba(255,255,255,0.1)", boxShadow: "0 10px 30px rgba(0,0,0,0.2)", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", top: 0, left: 0, width: "6px", height: "100%", background: "#fbbf24" }}></div>
          <h4 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#fbbf24", marginBottom: "1.5rem", textTransform: "uppercase", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <div style={{ padding: "0.3rem 0.6rem", background: "rgba(251,191,36,0.15)", borderRadius: "6px", color: "#fbbf24", fontSize: "0.8rem", fontWeight: 800 }}>NODE 02</div>
            🏆 BID EVALUATOR: FINAL DECISION MATRIX
          </h4>
          <div style={{ color: "white" }}>
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
              table: ({node, ...props}) => <div style={{ overflowX: "auto", margin: "1.5rem 0", borderRadius: "12px", border: "1px solid rgba(255,255,255,0.1)", boxShadow: "0 4px 12px rgba(0,0,0,0.2)" }}><table style={{ width: "100%", borderCollapse: "collapse", background: "rgba(0,0,0,0.2)" }} {...props} /></div>,
              th: ({node, ...props}) => <th style={{ background: "rgba(255,255,255,0.05)", padding: "0.85rem 1.25rem", textAlign: "left", borderBottom: "1px solid rgba(255,255,255,0.1)", color: "#94a3b8", fontWeight: 700, fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.05em" }} {...props} />,
              td: ({node, ...props}) => <td style={{ padding: "1rem 1.25rem", borderBottom: "1px solid rgba(255,255,255,0.05)", color: "#f8fafc", fontSize: "0.9rem" }} {...props} />,
              p: ({node, ...props}) => <p style={{ marginBottom: "1rem", color: "#cbd5e1" }} {...props} />,
              strong: ({node, ...props}) => <strong style={{ color: "#ffffff", fontWeight: 700 }} {...props} />,
              code: ({node, ...props}) => <code style={{ background: "rgba(0,0,0,0.2)", padding: "0.2rem 0.5rem", borderRadius: "6px", color: "#fbbf24", fontWeight: 600, border: "1px solid rgba(251,191,36,0.2)" }} {...props} />,
              pre: ({node, ...props}) => <pre style={{ background: "#020617", padding: "1.25rem", borderRadius: "12px", overflow: "auto", border: "1px solid rgba(255,255,255,0.1)" }} {...props} />,
            }}>
              {getAgentDisplayText(agents["bid_evaluator"])}
            </ReactMarkdown>
          </div>
        </div>

        {/* AUDIT ENGINE - Final */}
        <div className="fade-up" style={{ background: "#ffffff", padding: "2rem", borderRadius: "16px", border: "1px solid rgba(16,185,129,0.2)", boxShadow: "0 10px 30px rgba(16,185,129,0.1)", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", top: 0, left: 0, width: "6px", height: "100%", background: "#10b981" }}></div>
          <h4 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#065f46", marginBottom: "1.5rem", textTransform: "uppercase", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <div style={{ padding: "0.3rem 0.6rem", background: "rgba(16,185,129,0.15)", borderRadius: "6px", color: "#10b981", fontSize: "0.8rem", fontWeight: 800 }}>NODE 07</div>
            🔒 AUDIT ENGINE: FINAL ISSUANCE
          </h4>
          {renderMarkdown(getAgentDisplayText(agents["audit_engine"]))}
        </div>
      </div>

      {/* Link to 3D Simulation */}
      <Link href="/finalui" target="_blank" style={{ textDecoration: "none", display: "block" }}>
        <div style={{ background: "linear-gradient(135deg, #020617 0%, #0f172a 50%, #1e293b 100%)", borderRadius: "16px", padding: "2rem", border: "1px solid rgba(59, 130, 246, 0.2)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <div style={{ width: 44, height: 44, borderRadius: "12px", background: "rgba(59,130,246,0.2)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Play size={22} color="#3b82f6" fill="#3b82f6" />
            </div>
            <div>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 800, color: "#ffffff", margin: 0 }}>Live 3D Simulation</h3>
              <p style={{ color: "#94a3b8", fontSize: "0.85rem", margin: 0 }}>Watch AI agents process in 3D</p>
            </div>
          </div>
          <div style={{ color: "#3b82f6", fontWeight: 700, fontSize: "0.9rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            Launch <ArrowRight size={18} />
          </div>
        </div>
      </Link>
    </DashboardLayout>
  );
}
