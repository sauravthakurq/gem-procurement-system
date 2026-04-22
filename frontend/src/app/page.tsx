"use client";
import React, { useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '@/components/Sidebar';
import { ShieldCheck, Activity, AlertTriangle, Users, Bot, UploadCloud, File, CheckCircle2, ChevronRight, Loader2, Award, TrendingUp, BadgeCheck, XCircle, PenTool, Send, FileText, FileCheck2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTaskStore } from '@/store/useTaskStore';
import { saveFileToDB } from '@/utils/indexedDb';
import TenderDocument from '@/components/TenderDocument';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const API_BASE = "http://localhost:8000/api/v1";

const AGENT_NAMES = [
  "Vendor Scanner", "Bid Evaluator", "Fraud Detector",
  "Fair Price AI", "Compliance Auditor", "RA Monitor", "Audit Engine"
];

export default function Dashboard() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [apiResult, setApiResult] = useState<any>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [agentStatuses, setAgentStatuses] = useState<{ name: string, task: string, result: string, success: boolean, done: boolean }[]>([]);
  const [showDraftModal, setShowDraftModal] = useState(false);
  const [draftInput, setDraftInput] = useState("");
  const [drafting, setDrafting] = useState(false);
  const [draftDone, setDraftDone] = useState(false);
  const [securityFlags, setSecurityFlags] = useState<any[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isModelConfigured, setIsModelConfigured] = useState(false);
  const [showConfigError, setShowConfigError] = useState(false);

  
  // Chat Feature State
  const [chatMessages, setChatMessages] = useState<{role: string, content: string}[]>([
    {role: "assistant", content: "Hello! I am GeM AI. I'm connected and ready to help. Try asking me about my capabilities or connection status."}
  ]);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatModelUsed, setChatModelUsed] = useState("");
  const [activeEngine, setActiveEngine] = useState("Groq Cloud LLM");

  const { tasks, addTask, removeTask } = useTaskStore();
  const pdfTask = tasks.find(t => t.type === 'PDF_REPORT');

  useEffect(() => {
    if (pdfTask) {
      if (pdfTask.status === "RUNNING" || pdfTask.status === "PENDING" || pdfTask.status === "PAUSED") {
        setIsUploading(true);
        setLoadingStep(pdfTask.data?.loadingStep || 0);
        if (pdfTask.data?.agentStatuses) setAgentStatuses(pdfTask.data.agentStatuses);
        setShowResults(false);
        setApiError(pdfTask.status === "PAUSED" ? pdfTask.data?.error : null);
      } else if (pdfTask.status === "ERROR") {
        setApiError(pdfTask.data?.error || "Unknown error");
        setIsUploading(true);
      } else if (pdfTask.status === "COMPLETED") {
        setApiResult(pdfTask.data?.result);
        if (pdfTask.data?.agentStatuses) setAgentStatuses(pdfTask.data.agentStatuses);
        setLoadingStep(AGENT_NAMES.length);
        if (!showResults) {
          setTimeout(() => setShowResults(true), 1500);
        }
      }
    } else if (isUploading && !showResults) {
      // Task was cancelled or removed while we were uploading
      setIsUploading(false);
      setApiError(null);
      setFile(null);
    }
  }, [pdfTask, showResults, isUploading]);

  useEffect(() => {
    // Check model configuration
    const checkConfig = () => {
      const settingsStr = localStorage.getItem("gem_settings");
      let configured = false;
      if (settingsStr) {
        try {
          const parsed = JSON.parse(settingsStr);
          if (parsed.engine === "ollama" && parsed.custom_model) configured = true;
          else if ((parsed.engine === "groq" || parsed.engine === "custom") && 
                   ((parsed.api_keys && parsed.api_keys.length > 0) || 
                    (parsed.custom_api_key && parsed.custom_api_key.trim() !== ""))) {
            configured = true;
          }
        } catch (e) {}
      }
      setIsModelConfigured(configured);
      return configured;
    };
    checkConfig();

    // Fetch active LLM engine from settings
    fetch(`${API_BASE}/settings/llm-settings`)
      .then(r => r.json())
      .then(data => {
        if(data?.data?.engine === 'custom') {
          const url = data.data.custom_api_url || '';
          const model = data.data.custom_model || 'Local Model';
          if(url.includes('11434')) setActiveEngine(`Ollama / ${model}`);
          else if(url.includes('1234')) setActiveEngine(`LM Studio / ${model}`);
          else if(url.includes('groq')) setActiveEngine(`Groq / ${model}`);
          else if(url.includes('openai')) setActiveEngine(`OpenAI / ${model}`);
          else setActiveEngine(`Custom / ${model}`);
        } else if(data?.data?.engine === 'ollama') setActiveEngine(`Ollama`);
        else setActiveEngine('Groq Cloud LLM');
      })
      .catch(() => { });
    // Fetch real security flags from audit
    fetch(`${API_BASE}/audit/?per_page=3`)
      .then(r => r.json())
      .then(data => {
        if (data && Array.isArray(data)) setSecurityFlags(data);
      })
      .catch(() => { });

    // Restore state if they navigate away and come back
    const savedResult = sessionStorage.getItem("gem_analysis_result");
    if (savedResult) {
      try {
        setApiResult(JSON.parse(savedResult));
        setShowResults(true);
        setLoadingStep(AGENT_NAMES.length);
        setIsUploading(true);
        setFile(new window.File([], "previous_document.pdf"));
      } catch (e) { }
    }
  }, []);

  const stats = [
    { title: "Active Tenders", value: "24", icon: Activity, color: "var(--text-main)" },
    { title: "Bids Evaluated", value: "142", icon: Bot, color: "var(--status-success)" },
    { title: "Vendors Monitored", value: "89", icon: Users, color: "var(--gem-accent)" },
    { title: "Anomalies", value: "3", icon: AlertTriangle, color: "var(--status-danger)" },
  ];

  const processFile = useCallback(async (selectedFile: File) => {
    const settingsStr = localStorage.getItem("gem_settings");
    let configured = false;
    if (settingsStr) {
      try {
        const parsed = JSON.parse(settingsStr);
        if (parsed.engine === "ollama" && parsed.custom_model) configured = true;
        else if ((parsed.engine === "groq" || parsed.engine === "custom") && 
                 ((parsed.api_keys && parsed.api_keys.length > 0) || 
                  (parsed.custom_api_key && parsed.custom_api_key.trim() !== ""))) {
          configured = true;
        }
      } catch (e) {}
    }
    
    if (!configured) {
      setShowConfigError(true);
      return;
    }

    setShowConfigError(false);
    setFile(selectedFile);
    setIsUploading(true);
    setLoadingStep(0);
    setShowResults(false);
    setApiResult(null);
    setApiError(null);

    // Initialize agent statuses
    const initialStatuses = AGENT_NAMES.map(name => ({
      name, task: "Queued...", result: "", success: false, done: false
    }));
    setAgentStatuses(initialStatuses);

    // Add to global store
    const taskId = `pdf_report_${Date.now()}`;
    
    // Persist file to IndexedDB for F5 survival
    await saveFileToDB(taskId, selectedFile);

    addTask({
        id: taskId,
        type: 'PDF_REPORT',
        title: selectedFile.name,
        progress: 0,
        status: 'PENDING',
        data: { file: selectedFile, agentStatuses: initialStatuses },
        createdAt: Date.now()
    });
  }, [activeEngine, addTask]);

  const handleUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const selectedFile = e.target.files[0];
    processFile(selectedFile);
  }, [processFile]);

  useEffect(() => {
    let dragCounter = 0;

    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter++;
      if (e.dataTransfer?.items && e.dataTransfer.items.length > 0) {
        setIsDragging(true);
      }
    };

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer!.dropEffect = "copy";
      if (!isModelConfigured) {
         // Optionally you can not show the drop zone or show config error drop zone
      }
      setIsDragging(true);
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter--;
      if (dragCounter === 0) {
        setIsDragging(false);
      }
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      dragCounter = 0;
      
      if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile.type === "application/pdf" || droppedFile.name.toLowerCase().endsWith(".pdf")) {
          processFile(droppedFile);
        } else {
          setApiError("Only PDF files are accepted for drop upload.");
        }
      }
    };

    window.addEventListener("dragenter", handleDragEnter);
    window.addEventListener("dragover", handleDragOver);
    window.addEventListener("dragleave", handleDragLeave);
    window.addEventListener("drop", handleDrop);

    return () => {
      window.removeEventListener("dragenter", handleDragEnter);
      window.removeEventListener("dragover", handleDragOver);
      window.removeEventListener("dragleave", handleDragLeave);
      window.removeEventListener("drop", handleDrop);
    };
  }, [processFile]);

  const resetUpload = () => {
    setFile(null); setIsUploading(false); setLoadingStep(0);
    setShowResults(false); setApiResult(null); setApiError(null);
    setAgentStatuses([]);
    if (pdfTask) removeTask(pdfTask.id);
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if(e) e.preventDefault();
    if(!chatInput.trim() || isChatLoading) return;
    
    const newMessages = [...chatMessages, {role: "user", content: chatInput}];
    setChatMessages(newMessages);
    setChatInput("");
    setIsChatLoading(true);
    
    try {
      const res = await fetch(`${API_BASE}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages })
      });
      const data = await res.json();
      if(data.status === "success") {
        setChatMessages([...newMessages, data.message]);
        setChatModelUsed(data.model_used);
      } else {
        setChatMessages([...newMessages, {role: "assistant", content: "Error connecting to AI backend."}]);
      }
    } catch(err) {
      setChatMessages([...newMessages, {role: "assistant", content: "Connection failed. Check if local LLM or API is running."}]);
    }
    setIsChatLoading(false);
  };

  const handleDownloadPDF = async () => {
    const element = document.getElementById('tender-document-to-download');
    if (!element) return;

    const originalStyle = element.style.cssText;
    
    try {
      element.style.width = '794px';
      element.style.maxWidth = '794px';
      element.style.padding = '40px';
      
      const canvas = await html2canvas(element, {
        scale: 4,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
        windowWidth: 794,
      });
      
      element.style.cssText = originalStyle;

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      const pageWidth = 210;
      const pageHeight = 297;
      const imgWidth = pageWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pageHeight;
      }

      pdf.save(`GeM_Tender_Official_${Date.now()}.pdf`);
    } catch (error) {
      console.error("PDF generation failed:", error);
      element.style.cssText = originalStyle;
    }
  };

  const handlePrintDocument = () => {
    window.print();
  };

  // Build results summary from real data
  const agentsData = apiResult?.agents_analysis || {};
  const agentKeys = ["vendor_scanner", "bid_evaluator", "fraud_detector", "fair_price_ai", "compliance_auditor", "ra_monitor", "audit_engine"];
  const scores = agentKeys.map(k => agentsData[k]?.score ?? 0);
  const avgScore = scores.length > 0 ? Math.round(scores.reduce((a: number, b: number) => a + b, 0) / scores.length) : 0;

  return (
    <DashboardLayout>
      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes lucide-spin { to { transform: rotate(360deg); } }
        .lucide-spin { animation: lucide-spin 1s linear infinite; }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        .fade-up { animation: fadeUp 0.4s ease-out forwards; }
        @keyframes fadeInOverlay { from { opacity: 0; backdrop-filter: blur(0px); } to { opacity: 1; backdrop-filter: blur(12px); } }
        @keyframes scaleUpGlow { from { transform: scale(0.95); box-shadow: 0 0 0 rgba(255,255,255,0); } to { transform: scale(1.02); box-shadow: 0 0 40px rgba(255,255,255,0.15); } }
        @keyframes pulseGlow { 0% { box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.4); } 70% { box-shadow: 0 0 0 10px rgba(59, 130, 246, 0); } 100% { box-shadow: 0 0 0 0 rgba(59, 130, 246, 0); } }
        @keyframes shimmer { 0% { background-position: -1000px 0; } 100% { background-position: 1000px 0; } }
        .agent-shimmer { background-image: linear-gradient(90deg, #f8fafc 0%, #eff6ff 50%, #f8fafc 100%); background-size: 200% 100%; }
      `}} />

      {/* Global Drag Overlay */}
      {isDragging && (
        <div 
          style={{
            position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh",
            background: "rgba(0, 0, 0, 0.4)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)",
            zIndex: 99999, display: "flex", alignItems: "center", justifyContent: "center",
            animation: "fadeInOverlay 0.25s ease-out forwards", pointerEvents: "none"
          }}
        >
          <div 
            style={{
              width: "80%", height: "80%", border: "3px dashed rgba(255, 255, 255, 0.6)", borderRadius: "24px",
              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
              background: "rgba(255, 255, 255, 0.05)", animation: "scaleUpGlow 0.3s ease-out forwards",
            }}
          >
            <div style={{
              width: "96px", height: "96px", background: "rgba(255,255,255,0.1)", borderRadius: "50%",
              display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "1.5rem"
            }}>
              <UploadCloud size={48} color="white" />
            </div>
            <h2 style={{ color: "white", fontSize: "2.2rem", fontWeight: 700, margin: 0, fontFamily: "Inter, sans-serif" }}>Drop PDF to upload</h2>
            <p style={{ color: "rgba(255,255,255,0.8)", fontSize: "1.1rem", marginTop: "0.5rem" }}>Release anywhere to start AI analysis immediately</p>
          </div>
        </div>
      )}

      {showConfigError && (
        <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", background: "rgba(0,0,0,0.5)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 99999 }}>
          <div className="fade-up" style={{ background: "white", padding: "2.5rem", borderRadius: "24px", width: "90%", maxWidth: "500px", boxShadow: "0 20px 40px rgba(0,0,0,0.15)", textAlign: "center" }}>
            <AlertTriangle size={48} color="#ef4444" style={{ margin: "0 auto 1rem" }} />
            <h3 style={{ fontSize: "1.5rem", fontWeight: 800, marginBottom: "0.75rem", color: "#0f172a" }}>Configuration Required</h3>
            <p style={{ color: "#64748b", marginBottom: "2rem", lineHeight: 1.6 }}>Model not configured. Please set up an AI model to continue.</p>
            <div style={{ display: "flex", gap: "1rem", justifyContent: "center" }}>
              <button onClick={() => setShowConfigError(false)} style={{ padding: "0.75rem 1.5rem", background: "#f1f5f9", color: "#475569", borderRadius: "10px", fontWeight: 600, border: "none", cursor: "pointer" }}>Cancel</button>
              <button onClick={() => router.push('/settings')} style={{ padding: "0.75rem 1.5rem", background: "#3b82f6", color: "white", borderRadius: "10px", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                Open Settings <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <div>
          <h2 style={{ fontSize: "1.6rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <ShieldCheck size={24} color="var(--text-main)" /> Bid Management Pipeline
          </h2>
          <p style={{ marginTop: "0.2rem", color: "var(--text-muted)", fontSize: "0.85rem", maxWidth: "600px" }}>Manage tender submissions, analyze financial deltas, and oversee autonomous evaluation.</p>
        </div>
        <div style={{ background: "rgba(16, 185, 129, 0.1)", color: "var(--status-success)", padding: "0.45rem 0.85rem", borderRadius: "8px", border: "1px solid rgba(16, 185, 129, 0.25)", display: "flex", alignItems: "center", gap: "0.4rem", fontWeight: 600, fontSize: "0.8rem" }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#10b981" }} /> System Nominal
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1rem", marginBottom: "2rem" }}>
        {stats.map((stat, idx) => (
          <div key={idx} style={{ padding: "1.25rem", borderLeft: `3px solid ${stat.color}`, background: "#ffffff", borderRadius: "12px", border: "1px solid rgba(0,0,0,0.06)", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.75rem" }}>
              <span style={{ fontWeight: 600, color: "var(--text-muted)", fontSize: "0.8rem" }}>{stat.title}</span>
              <stat.icon size={18} color={stat.color} />
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 800, color: "var(--text-main)" }}>{stat.value}</div>
          </div>
        ))}
      </div>

      {/* UPLOAD SECTION */}
      <div 
        onClick={() => { if(showResults) router.push('/draft-report'); }}
        style={{ padding: "2.5rem", marginBottom: "2rem", textAlign: "center", background: "#ffffff", borderRadius: "16px", border: "1px solid rgba(0,0,0,0.06)", boxShadow: showResults ? "0 10px 40px rgba(0,0,0,0.08)" : "0 4px 20px rgba(0,0,0,0.04)", position: "relative", overflow: "hidden", cursor: showResults ? "pointer" : "default", transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)", transform: "translateY(0)" }}
        onMouseOver={(e) => { if(showResults) e.currentTarget.style.transform = "translateY(-6px)"; }}
        onMouseOut={(e) => { if(showResults) e.currentTarget.style.transform = "translateY(0)"; }}
      >
        {!isUploading ? (
          <>
            <div style={{ width: "72px", height: "72px", background: "linear-gradient(135deg, #eff6ff, #dbeafe)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.25rem", color: "#3b82f6" }}>
              <UploadCloud size={32} />
            </div>
            <h3 style={{ fontSize: "1.35rem", fontWeight: 700, marginBottom: "0.4rem" }}>Initialize AI Procurement Scan</h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginBottom: "1.5rem", maxWidth: "520px", margin: "0 auto 1.5rem", lineHeight: 1.5 }}>
              Upload a real PDF — All 8 AI agents will run REAL inference using {activeEngine} on the extracted text.
            </p>
            <div style={{ display: "flex", gap: "1rem", justifyContent: "center" }}>
              <div style={{ position: "relative", display: "inline-block" }}>
                <button style={{ background: "#111827", color: "white", padding: "0.85rem 1.75rem", borderRadius: "10px", fontWeight: 600, fontSize: "0.9rem", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <File size={18} /> Select Secure Document
                </button>
                <input type="file" onChange={handleUpload} accept=".pdf,.doc,.docx,.csv,.xlsx,.jpg,.jpeg,.png"
                  style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", opacity: 0, cursor: "pointer" }} />
              </div>
              <button onClick={() => setShowDraftModal(true)} style={{ background: "transparent", color: "#111827", padding: "0.85rem 1.75rem", borderRadius: "10px", fontWeight: 600, fontSize: "0.9rem", border: "2px solid #e2e8f0", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <PenTool size={18} /> Draft AI Tender
              </button>
            </div>
            <div style={{ marginTop: "1.25rem", fontSize: "0.75rem", color: "var(--text-muted)" }}>Supported: PDF, DOCX, Images • Max 50MB</div>
          </>
        ) : !showResults ? (
          <div style={{ maxWidth: "650px", margin: "0 auto", textAlign: "left" }}>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "1.25rem", color: "var(--text-main)", display: "flex", alignItems: "center", gap: "0.6rem", justifyContent: "center" }}>
              <Bot size={22} color="#3b82f6" /> {apiError ? "Processing Error" : "AI Agents Processing Document..."}
            </h3>
            {file && (
              <div style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "1rem 1.25rem", background: "linear-gradient(145deg, #ffffff, #f8fafc)", borderRadius: "14px", border: "1px solid rgba(0,0,0,0.06)", boxShadow: "0 4px 12px rgba(0,0,0,0.03)", marginBottom: "2rem", fontSize: "0.9rem" }}>
                <div style={{ padding: "0.6rem", background: "rgba(59, 130, 246, 0.1)", borderRadius: "10px", animation: "pulseGlow 2s infinite" }}>
                  <File size={22} color="#3b82f6" />
                </div>
                <div style={{ display: "flex", flexDirection: "column" }}>
                   <span style={{ fontWeight: 700, color: "#0f172a", fontSize: "0.95rem" }}>{file.name}</span>
                   <span style={{ color: "#64748b", fontSize: "0.8rem", marginTop: "0.15rem" }}>{(file.size / 1024).toFixed(0)} KB • Secure Analysis Active</span>
                </div>
                <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "0.5rem", color: "#3b82f6", fontWeight: 700, fontSize: "0.8rem", background: "rgba(59, 130, 246, 0.08)", padding: "0.4rem 0.8rem", borderRadius: "20px" }}>
                   <Loader2 size={16} className="lucide-spin" /> Processing
                </div>
              </div>
            )}
            {apiError && (
              <div style={{ padding: "1.25rem", background: "linear-gradient(135deg, #fef2f2, #fee2e2)", borderRadius: "12px", border: "1px solid #fecaca", color: "#991b1b", fontSize: "0.9rem", marginBottom: "1rem", textAlign: "center" }}>
                <XCircle size={32} color="#dc2626" style={{ margin: "0 auto 0.75rem", display: "block" }} />
                <div style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "0.3rem" }}>Network Error: Please Try Again</div>
                <div style={{ fontSize: "0.82rem", color: "#b91c1c", marginBottom: "1rem" }}>{apiError}</div>
                <button onClick={resetUpload} style={{ padding: "0.6rem 1.5rem", background: "#dc2626", color: "white", border: "none", borderRadius: "8px", cursor: "pointer", fontSize: "0.85rem", fontWeight: 600 }}>↻ Retry Upload</button>
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {agentStatuses.map((agent, index) => {
                const isComplete = agent.done;
                const isActive = index === loadingStep && !agent.done;
                return (
                  <div key={index} className={`fade-up${isActive ? " agent-shimmer" : ""}`} style={{
                    padding: "1rem 1.25rem", borderRadius: "14px",
                    backgroundColor: isComplete ? (agent.success ? "rgba(16, 185, 129, 0.04)" : "rgba(239, 68, 68, 0.04)") : isActive ? "transparent" : "#fafafa",
                    animation: isActive ? `shimmer 2s linear ${index * 0.05}s infinite` : `fadeUp 0.4s ease-out ${index * 0.05}s forwards`,
                    border: "1px solid", borderColor: isComplete ? (agent.success ? "rgba(16, 185, 129, 0.2)" : "rgba(239, 68, 68, 0.2)") : isActive ? "rgba(59, 130, 246, 0.3)" : "rgba(226, 232, 240, 0.6)",
                    boxShadow: isActive ? "0 4px 12px rgba(59, 130, 246, 0.08)" : "none",
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    opacity: !isComplete && !isActive ? 0.5 : 1,
                    transform: isActive ? "scale(1.02)" : "scale(1)",
                    transition: "opacity 0.3s, transform 0.3s, border-color 0.3s, box-shadow 0.3s, background-color 0.3s"
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "1rem", flex: 1 }}>
                      {isComplete ? (agent.success ? <CheckCircle2 size={20} color="#10b981" /> : <AlertTriangle size={20} color="#ef4444" />) : isActive ? <Loader2 size={20} color="#3b82f6" className="lucide-spin" /> : <div style={{ width: "20px", height: "20px", borderRadius: "50%", border: "2px solid #cbd5e1" }} />}
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.95rem", color: isComplete || isActive ? "#0f172a" : "#64748b" }}>{agent.name}</div>
                        <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", display: isActive || isComplete ? "block" : "none", marginTop: "0.15rem" }}>{isComplete ? agent.result : agent.task}</div>
                      </div>
                    </div>
                    <span style={{ fontSize: "0.75rem", fontWeight: 800, padding: "0.25rem 0.6rem", borderRadius: "8px", background: isComplete ? (agent.success ? "#dcfce7" : "#fee2e2") : isActive ? "rgba(59, 130, 246, 0.1)" : "transparent", color: isComplete ? (agent.success ? "#16a34a" : "#dc2626") : isActive ? "#3b82f6" : "#94a3b8" }}>
                      {isComplete ? (agent.success ? "PASS" : "FLAG") : isActive ? "SCANNING" : "QUEUED"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* REAL RESULTS VIEW */
          <div style={{ maxWidth: "800px", margin: "0 auto", textAlign: "left" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem" }}>
              <h3 style={{ fontSize: "1.2rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.6rem", margin: 0 }}>
                <Award size={22} color="#10b981" /> AI Analysis Complete — Real Results
              </h3>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button onClick={(e) => { e.stopPropagation(); router.push('/draft-report'); }} style={{ padding: "0.5rem 1rem", background: "#111827", color: "white", borderRadius: "8px", border: "none", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  Full Report (Charts) <ChevronRight size={14} />
                </button>
                <button onClick={(e) => { e.stopPropagation(); resetUpload(); }} style={{ padding: "0.5rem 1rem", background: "#f1f5f9", color: "#64748b", borderRadius: "8px", border: "1px solid #e2e8f0", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer" }}>New Scan</button>
              </div>
            </div>

            {/* Overall Score */}
            <div className="fade-up" style={{ background: avgScore >= 70 ? "linear-gradient(135deg, #f0fdf4, #ecfdf5)" : avgScore >= 40 ? "linear-gradient(135deg, #fffbeb, #fef3c7)" : "linear-gradient(135deg, #fef2f2, #fee2e2)", borderRadius: "14px", padding: "1.5rem", border: `1px solid ${avgScore >= 70 ? "#bbf7d0" : avgScore >= 40 ? "#fde68a" : "#fecaca"}`, marginBottom: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.75rem" }}>
                <div style={{ width: 44, height: 44, borderRadius: "12px", background: avgScore >= 70 ? "#dcfce7" : avgScore >= 40 ? "#fef3c7" : "#fee2e2", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <BadgeCheck size={24} color={avgScore >= 70 ? "#16a34a" : avgScore >= 40 ? "#d97706" : "#dc2626"} />
                </div>
                <div>
                  <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>Overall AI Confidence: {avgScore}/100</div>
                  <div style={{ fontSize: "0.8rem", color: "#64748b" }}>Based on real analysis from {Object.keys(agentsData).length} agents</div>
                </div>
              </div>
            </div>

            {/* Agent Scores Grid */}
            <div style={{ background: "#fafafa", borderRadius: "12px", border: "1px solid #f1f5f9", overflow: "hidden" }}>
              <div style={{ padding: "0.75rem 1rem", background: "#f8fafc", borderBottom: "1px solid #f1f5f9", fontSize: "0.8rem", fontWeight: 600, color: "#64748b", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <TrendingUp size={14} /> All Agent Results (Real AI Analysis)
              </div>
              {agentKeys.map((key, idx) => {
                const agent = agentsData[key];
                if (!agent) return null;
                const score = agent.score ?? 0;
                const color = score >= 70 ? "#10b981" : score >= 40 ? "#f59e0b" : "#ef4444";
                return (
                  <div key={key} onClick={() => router.push('/draft-report')} className="fade-up hover-effect" style={{ padding: "0.85rem 1rem", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: idx < agentKeys.length - 1 ? "1px solid #f1f5f9" : "none", background: "white", animationDelay: `${idx * 0.05}s`, cursor: "pointer", transition: "background 0.2s" }} onMouseOver={e => e.currentTarget.style.background = "#f8fafc"} onMouseOut={e => e.currentTarget.style.background = "white"}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flex: 1 }}>
                      <div style={{ width: 32, height: 32, borderRadius: "8px", background: `${color}15`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.8rem", fontWeight: 800, color }}>{idx + 1}</div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{agent.agent_name || AGENT_NAMES[idx]}</div>
                        <div style={{ fontSize: "0.75rem", color: "#94a3b8", maxWidth: "400px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {typeof agent.summary === "string" ? agent.summary.slice(0, 80) : `${agent.agent_alias || ""}`}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                      <div style={{ width: 80, height: 6, background: "#f1f5f9", borderRadius: "3px", overflow: "hidden" }}>
                        <div style={{ width: `${score}%`, height: "100%", background: color, borderRadius: "3px", transition: "width 1s ease" }} />
                      </div>
                      <div style={{ width: 44, textAlign: "center", fontWeight: 800, fontSize: "0.85rem", color, background: `${color}12`, padding: "0.3rem", borderRadius: "6px" }}>{score}</div>
                    </div>
                  </div>
                );
              })}
            </div>


          </div>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
        <div style={{ padding: "0", overflow: "hidden", background: "#ffffff", borderRadius: "12px", border: "1px solid rgba(0,0,0,0.06)" }}>
          <div style={{ padding: "1rem 1.25rem", borderBottom: "1px solid #f1f5f9", fontWeight: 600, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.9rem" }}>
            Enrolled Entities
            <Link href="/vendors" style={{ fontSize: "0.78rem", color: "var(--text-muted)", display: "flex", alignItems: "center", textDecoration: "none" }}>View All <ChevronRight size={14} /></Link>
          </div>
          <div style={{ padding: "1.25rem" }}>
            <p style={{ color: "#475569", fontSize: "0.85rem", margin: "0 0 1rem 0", lineHeight: 1.5 }}>
              Real-time intelligence and compliance scores for registered defense & enterprise vendors.
            </p>
            {isUploading && !showResults ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem", animation: "fadeUp 0.3s ease-out" }}>
                <div style={{ padding: "1rem", background: "rgba(59, 130, 246, 0.05)", borderRadius: "10px", border: "1px dashed rgba(59, 130, 246, 0.3)", textAlign: "center" }}>
                   <Loader2 size={24} color="#3b82f6" className="lucide-spin" style={{ margin: "0 auto 0.5rem" }} />
                   <div style={{ fontSize: "0.8rem", fontWeight: 700, color: "#3b82f6" }}>Cross-referencing Entities...</div>
                   <div style={{ fontSize: "0.7rem", color: "#64748b", marginTop: "0.25rem" }}>Extracting vendor details from {file?.name}</div>
                </div>
              </div>
            ) : showResults && agentsData?.vendor_scanner ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem", padding: "0.75rem", background: "#f0f9ff", borderRadius: "10px", border: "1px solid #e0f2fe" }}>
                  <div style={{ background: "#3b82f6", padding: "0.4rem", borderRadius: "8px" }}><Users size={16} color="white" /></div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "#0c4a6e" }}>Entities Extracted</div>
                    <div style={{ color: "#0369a1", fontSize: "0.78rem" }}>Found {agentsData.vendor_scanner.entities_found || "multiple"} potential vendors in {file?.name}</div>
                  </div>
                </div>
                {agentsData.fraud_detector?.flags?.length > 0 ? agentsData.fraud_detector.flags.map((flag: any, idx: number) => (
                  <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem", padding: "0.75rem", background: "#fff1f2", borderRadius: "10px", border: "1px solid #ffe4e6" }}>
                    <div style={{ background: "#ef4444", padding: "0.4rem", borderRadius: "8px" }}><AlertTriangle size={16} color="white" /></div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "#991b1b" }}>AI FLAG: {flag.type || "Anomaly"}</div>
                      <div style={{ color: "#b91c1c", fontSize: "0.78rem" }}>{flag.reason || "Suspicious bidding pattern detected."}</div>
                    </div>
                  </div>
                )) : (
                  <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem", padding: "0.75rem", background: "#f0fdf4", borderRadius: "10px", border: "1px solid #dcfce7" }}>
                    <div style={{ background: "#10b981", padding: "0.4rem", borderRadius: "8px" }}><BadgeCheck size={16} color="white" /></div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "0.85rem", color: "#166534" }}>Entity Compliance Verified</div>
                      <div style={{ color: "#15803d", fontSize: "0.78rem" }}>No active security flags for detected entities in this batch.</div>
                    </div>
                  </div>
                )}
              </div>
            ) : securityFlags.length > 0 ? securityFlags.map((flag, idx) => (
              <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem", marginBottom: idx < securityFlags.length - 1 ? "1.25rem" : 0, paddingBottom: idx < securityFlags.length - 1 ? "1.25rem" : 0, borderBottom: idx < securityFlags.length - 1 ? "1px solid #f8fafc" : "none" }}>
                <div style={{ background: "#fef2f2", padding: "0.4rem", borderRadius: "8px" }}><AlertTriangle size={16} color="var(--status-danger)" /></div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: "0.85rem", marginBottom: "0.15rem" }}>{flag.action ? flag.action.toUpperCase() : "ALERT"}</div>
                  <div style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>{flag.resource_type || "System"} • {(flag.details && flag.details.reason) || "Flagged by AI Security"}</div>
                </div>
              </div>
            )) : (
              <div style={{ color: "#94a3b8", fontSize: "0.85rem" }}>No active security flags for enrolled entities.</div>
            )}
          </div>
        </div>
        <Link href="/finalui" target="_blank" style={{ textDecoration: "none", display: "block" }}>
          <div style={{ padding: "0", overflow: "hidden", background: showResults ? "linear-gradient(135deg, #064e3b, #065f46)" : isUploading && !showResults ? "linear-gradient(135deg, #0f172a, #1e293b)" : "linear-gradient(135deg, #020617, #0f172a)", borderRadius: "12px", border: showResults ? "1px solid rgba(16,185,129,0.4)" : isUploading && !showResults ? "1px solid rgba(59,130,246,0.5)" : "1px solid rgba(59,130,246,0.15)", height: "100%", cursor: "pointer", transition: "all 0.3s ease" }}>
            <div style={{ padding: "1rem 1.25rem", borderBottom: "1px solid rgba(255,255,255,0.06)", fontWeight: 600, display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.9rem", color: "#e2e8f0" }}>
              Live AI Simulation
              <span style={{ fontSize: "0.78rem", color: showResults ? "#10b981" : isUploading && !showResults ? "#3b82f6" : "#64748b", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                {showResults ? "Pipeline Synchronized" : isUploading && !showResults ? "Active Pipeline" : "Open"} <ChevronRight size={14} />
              </span>
            </div>
            <div style={{ padding: "1.5rem 1.25rem", display: "flex", flexDirection: "column", gap: "0.5rem", color: "#94a3b8", fontSize: "0.75rem", fontFamily: "monospace" }}>
              <div style={{ display: "flex", gap: "0.4rem" }}><span style={{ color: "#10b981" }}>[INFO]</span> 8 AI Agents deployed & active</div>
              <div style={{ display: "flex", gap: "0.4rem" }}>
                <span style={{ color: "#3b82f6" }}>[LIVE]</span> {showResults ? `Analysis of ${file?.name?.slice(0,15)}... complete` : isUploading && !showResults ? `Analyzing ${file?.name?.slice(0,15)}...` : 'Real-time 3D procurement pipeline'}
              </div>
              <div style={{ marginTop: "0.75rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: showResults ? "#10b981" : isUploading && !showResults ? "#3b82f6" : "#10b981", animation: "pulseGlow 2s infinite" }} />
                <span style={{ color: "#e2e8f0", fontFamily: "Inter, sans-serif", fontWeight: 600, fontSize: "0.78rem" }}>{showResults ? "Simulation Data Ready" : isUploading && !showResults ? "Inference Active..." : "System nominal. Tap to explore."}</span>
              </div>
            </div>
          </div>
        </Link>
      </div>

      {/* GeM AI Chatbot Section — removed from dashboard */}

      {/* DRAFT TENDER MODAL */}
      {showDraftModal && (
        <div style={{ position: "fixed", top: 0, left: 0, width: "100%", height: "100%", background: "rgba(0,0,0,0.6)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 9999, padding: draftDone ? "0" : "2rem" }}>
          <div className="fade-up" style={{ background: "#ffffff", padding: "0", borderRadius: draftDone ? "0" : "24px", width: draftDone ? "100%" : "90%", maxWidth: draftDone ? "100%" : "700px", height: draftDone ? "100%" : "auto", maxHeight: draftDone ? "100%" : "95vh", boxShadow: draftDone ? "none" : "0 25px 50px -12px rgba(0,0,0,0.5)", border: draftDone ? "none" : "1px solid rgba(255,255,255,0.2)", display: "flex", flexDirection: "column", overflow: "hidden" }}>
            
            {!draftDone ? (
              <div style={{ padding: "2.5rem" }}>
                <h3 style={{ fontSize: "1.8rem", fontWeight: 800, marginBottom: "0.75rem", display: "flex", alignItems: "center", gap: "0.6rem", color: "#0f172a" }}>
                  <div style={{ background: "#eff6ff", padding: "0.6rem", borderRadius: "12px", display: "flex", alignItems: "center", border: "1px solid #bfdbfe" }}><PenTool size={28} color="#2563eb" /></div> 
                  AI Tender Drafter
                </h3>
                <p style={{ color: "#475569", marginBottom: "1.5rem", lineHeight: 1.6, fontSize: "1.05rem" }}>Describe your procurement requirements in detail. GeM AI will structure it into a fully compliant, print-ready government tender document.</p>

                <div style={{ background: "#fafafa", borderRadius: "12px", padding: "1.5rem", border: "1px solid #e2e8f0", marginBottom: "1.5rem" }}>
                  <label style={{ display: "block", fontSize: "0.9rem", fontWeight: 700, color: "#1e293b", marginBottom: "0.75rem" }}>Procurement Details & Specifications</label>
                  <textarea
                    value={draftInput} onChange={e => setDraftInput(e.target.value)}
                    placeholder={"E.g., We need 500 laptops for the education department.\nMinimum i5 processor, 16GB RAM, 512GB SSD.\nWarranty 3 years. Delivery within 60 days.\nPreference to Make in India vendors..."}
                    style={{ width: "100%", height: "180px", padding: "1rem", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "1.05rem", fontFamily: "inherit", resize: "none", outline: "none", background: "#fff" }}
                  />
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "1rem", color: "#64748b", fontSize: "0.85rem" }}>
                    <Bot size={16} /> AI generates legal clauses, compliance matrices, BOQ & eligibility criteria from your text.
                  </div>
                </div>

                <div style={{ display: "flex", gap: "1rem", justifyContent: "flex-end" }}>
                  <button onClick={() => setShowDraftModal(false)} style={{ padding: "0.85rem 1.75rem", background: "transparent", color: "#475569", fontWeight: 600, border: "1px solid #cbd5e1", cursor: "pointer", borderRadius: "10px", fontSize: "1rem" }}>Cancel</button>
                  <button 
                    onClick={() => { if(!draftInput.trim()) return; setDrafting(true); setTimeout(() => { setDrafting(false); setDraftDone(true); }, 2500); }} 
                    disabled={!draftInput.trim()}
                    style={{ padding: "0.85rem 2rem", background: draftInput.trim() ? "linear-gradient(135deg, #1e293b, #0f172a)" : "#94a3b8", color: "white", borderRadius: "10px", fontWeight: 600, border: "none", cursor: draftInput.trim() ? "pointer" : "not-allowed", display: "flex", alignItems: "center", gap: "0.75rem", fontSize: "1rem", boxShadow: draftInput.trim() ? "0 10px 15px -3px rgba(0,0,0,0.1)" : "none", opacity: draftInput.trim() ? 1 : 0.7 }}
                  >
                    {drafting ? <Loader2 size={20} className="lucide-spin" /> : <Bot size={20} />} {drafting ? "Synthesizing Document..." : "Generate Official Tender"}
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", height: "100%", animation: "fadeUp 0.4s ease-out" }}>
                {/* Modal Header Bar */}
                <div style={{ padding: "1rem 2rem", background: "#fff", borderBottom: "1px solid #d1d5db", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
                   <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                      <div style={{ width: 44, height: 44, background: "#dcfce7", borderRadius: "12px", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid #bbf7d0" }}>
                        <CheckCircle2 size={24} color="#16a34a" />
                      </div>
                      <div>
                        <h4 style={{ fontSize: "1.15rem", fontWeight: 800, margin: 0, color: "#0f172a" }}>Official Tender Document Generated</h4>
                        <span style={{ fontSize: "0.82rem", color: "#64748b" }}>GeM AI Intelligence Suite • 100% Compliant</span>
                      </div>
                   </div>
                   <div style={{ display: "flex", gap: "0.75rem" }}>
                     <button onClick={() => { setDraftDone(false); setDrafting(false); }} style={{ padding: "0.6rem 1.25rem", background: "#f1f5f9", color: "#475569", borderRadius: "8px", fontWeight: 600, border: "1px solid #e2e8f0", cursor: "pointer", fontSize: "0.85rem" }}>
                       ← Edit Requirements
                     </button>
                      <button 
                        onClick={handlePrintDocument}
                        style={{ padding: "0.6rem 1.25rem", background: "#f1f5f9", color: "#475569", borderRadius: "8px", fontWeight: 600, border: "1px solid #e2e8f0", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem" }}
                      >
                        <Bot size={16} /> Print / Save PDF
                      </button>
                      <button 
                        onClick={handleDownloadPDF}
                        style={{ padding: "0.6rem 1.25rem", background: "#111827", color: "white", borderRadius: "8px", fontWeight: 600, border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem" }}
                      >
                        <FileText size={16} /> Direct Download
                      </button>
                     <button onClick={() => { setShowDraftModal(false); setDraftDone(false); setDraftInput(""); }} style={{ padding: "0.6rem 1.25rem", background: "transparent", border: "1px solid #e2e8f0", borderRadius: "8px", color: "#64748b", fontWeight: 600, cursor: "pointer", fontSize: "0.85rem" }}>✕ Close</button>
                   </div>
                </div>

                {/* Document Viewer Area */}
                <div style={{ flex: 1, overflowY: "auto", padding: "2.5rem 1.5rem", display: "flex", justifyContent: "center", background: "#ffffff" }}>
                  <TenderDocument userInput={draftInput} />
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
