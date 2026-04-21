"use client";
import React, { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/Sidebar";
import { useTaskStore } from "@/store/useTaskStore";
import { Settings, Cpu, HardDrive, Globe, Plus, Trash2, Key, Server, Save, Activity, CheckCircle2, XCircle, Download, Database, Play } from "lucide-react";

const RECOMMENDED_MODELS = [
    { id: "qwen3:1.7b", name: "Qwen3 1.7B", desc: "The 1.7B parameter version of the Qwen3 model family.", size: "1.1 GB" },
    { id: "qwen3:4b", name: "Qwen3 4B", desc: "The 4B parameter version of the Qwen3 model family.", size: "2.4 GB" },
    { id: "qwen3:8b", name: "Qwen3 8B", desc: "The 8B parameter version of the Qwen3 model family.", size: "4.7 GB" },
    { id: "gemma3:4b", name: "Gemma 3 4B", desc: "State-of-the-art image + text input models from Google, built from the same research and tech used to create the Gemini models", size: "2.5 GB" },
    { id: "gemma3:1b", name: "Gemma 3 1B", desc: "Tiny text-only variant of Gemma 3: Google’s latest open-weight model family", size: "1.2 GB" },
    { id: "granite3.2:8b", name: "Granite 3.2 8B", desc: "A small and capable LLM from IBM", size: "4.5 GB" },
    { id: "qwen2.5-vl:7b", name: "Qwen2.5 VL 7B", desc: "A 7B Vision Language Model (VLM) from the Qwen2.5 family", size: "4.7 GB" },
    { id: "granite3.1-dense:8b", name: "Granite 3.1 8B", desc: "Dense LLM from IBM supporting up to 128K context length, trained on 12T tokens. Suitable for general instructions following.", size: "4.5 GB" },
    { id: "mistral-nemo", name: "Mistral Nemo Instruct 2407", desc: "A slightly larger 12B parameter model from Mistral AI, NeMo offers a long 128k token context length.", size: "7.1 GB" },
    { id: "gemma2:9b", name: "Gemma 2 9B", desc: "The mid-sized option of the Gemma 2 model family. Built by Google.", size: "5.5 GB" },
    { id: "mistral:7b-instruct-v0.3", name: "Mistral 7B Instruct v0.3", desc: "One of the most popular open-source LLMs, known for strong balance of speed, size, and performance.", size: "4.1 GB" }
];

export default function SettingsPage() {
  const [llmConfig, setLlmConfig] = useState({
    engine: "ollama",
    custom_api_url: "https://api.groq.com/openai/v1/chat/completions",
    custom_api_key: "",
    custom_model: "llama-3.1-8b-instant"
  });
  
  const [apiKeys, setApiKeys] = useState<string[]>([""]);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [customMode, setCustomMode] = useState<"api" | "local">("api");
  const { tasks, addTask } = useTaskStore();

  // OLLAMA SPECIFIC STATES
  const [installedModels, setInstalledModels] = useState<any[]>([]);
  const [ollamaConnected, setOllamaConnected] = useState<boolean>(true);
  const [startingOllama, setStartingOllama] = useState(false);

  useEffect(() => {
    try {
        const saved = localStorage.getItem("gem_settings");
        if (saved) {
            const data = JSON.parse(saved);
            setLlmConfig(prev => ({...prev, ...data}));
            if (data.api_keys && data.api_keys.length > 0) {
                setApiKeys(data.api_keys);
            } else if (data.custom_api_key) {
                setApiKeys([data.custom_api_key]);
            }
        }
    } catch(e) {}
  }, []);

  useEffect(() => {
    if(llmConfig.engine === "ollama") {
        fetchOllamaModels();
    }
  }, [llmConfig.engine]);

  const fetchOllamaModels = async () => {
    try {
        const res = await fetch("http://localhost:11434/api/tags");
        if(res.ok) {
            const data = await res.json();
            setInstalledModels(data.models || []);
            setOllamaConnected(true);
        } else {
            setOllamaConnected(false);
        }
    } catch(err) {
        setOllamaConnected(false);
    }
  };

  const pullModel = async (name: string) => {
    addTask({
        id: `download_${name}_${Date.now()}`,
        type: 'MODEL_DOWNLOAD',
        title: name,
        progress: 0,
        status: 'PENDING',
        createdAt: Date.now()
    });
    alert(`Download for ${name} initiated in background. You can navigate away.`);
  };

  const deleteModel = async (name: string) => {
    if(!confirm(`Are you sure you want to completely remove ${name} from your system?`)) return;
    try {
        await fetch("http://localhost:11434/api/delete", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name })
        });
        await fetchOllamaModels();
        if(llmConfig.custom_model === name) {
            setLlmConfig(prev => ({...prev, custom_model: ""}));
        }
    } catch(err) {
        alert("Failed to delete model.");
    }
  };

  const activateOllamaModel = (name: string) => {
      setLlmConfig(prev => ({
          ...prev, 
          engine: "ollama",
          custom_model: name, 
          custom_api_url: "http://localhost:11434/api/chat"
      }));
  };

  const startOllamaEngine = async () => {
    setStartingOllama(true);
    try {
        const res = await fetch("http://127.0.0.1:8000/api/v1/settings/start-ollama", {
            method: "POST"
        });
        const data = await res.json();
        
        // Wait a few seconds then refresh models
        setTimeout(() => {
            fetchOllamaModels();
            setStartingOllama(false);
            alert(data.message);
        }, 3000);
    } catch(e) {
        alert("Failed to send start command to backend.");
        setStartingOllama(false);
    }
  };

  const handleKeyChange = (index: number, value: string) => {
    const newKeys = [...apiKeys];
    newKeys[index] = value;
    setApiKeys(newKeys);
  };

  const addKeyRow = () => setApiKeys([...apiKeys, ""]);
  
  const removeKeyRow = (index: number) => {
    if (apiKeys.length > 1) {
        const newKeys = [...apiKeys];
        newKeys.splice(index, 1);
        setApiKeys(newKeys);
    }
  };

  const saveSettings = async () => {
    setSaving(true); setTestResult(null);
    const payload = {
        ...llmConfig,
        api_keys: apiKeys.filter(k => k.trim() !== ""),
        custom_api_key: apiKeys[0] || ""
    };
    try {
      localStorage.setItem("gem_settings", JSON.stringify(payload));
      
      const res = await fetch("http://127.0.0.1:8000/api/v1/settings/llm-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            engine: payload.engine,
            custom_api_url: payload.custom_api_url,
            custom_api_key: payload.custom_api_key,
            custom_model: payload.custom_model
        })
      });
      
      if (!res.ok) throw new Error("Backend synchronization failed");

      await new Promise(resolve => setTimeout(resolve, 500));
      alert("Platform Configuration Secured and Persisted.");
    } catch(e) {
      alert("Failed to synchronize configuration: " + e);
    } finally { setSaving(false); }
  };

  const testConnection = async () => {
    setTesting(true); setTestResult(null);
    try {
      const payload = {
          engine: llmConfig.engine,
          custom_api_url: llmConfig.custom_api_url,
          custom_api_key: apiKeys[0] || "",
          custom_model: llmConfig.custom_model
      };
      const saveRes = await fetch("http://127.0.0.1:8000/api/v1/settings/llm-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if(!saveRes.ok) throw new Error("Could not sync settings to backend for test.");

      const testRes = await fetch("http://127.0.0.1:8000/api/v1/chat/completions", {
         method: "POST",
         headers: { "Content-Type": "application/json" },
         body: JSON.stringify({ messages: [{role: "user", content: "Reply with exactly 'OK' and nothing else."}] })
      });
      const data = await testRes.json();
      
      if(testRes.ok && data.status === "success") {
          const replyText = data.message?.content || "";
          setTestResult({ success: true, message: `Real connection successful! Model replied: "${replyText.substring(0, 30)}"` });
      } else {
          setTestResult({ success: false, message: `Test failed: ${data.message?.content || JSON.stringify(data.message) || 'Unknown error'}` });
      }
    } catch(e: any) {
      setTestResult({ success: false, message: `Connection failed: ${e.message}` });
    } finally { setTesting(false); }
  };

  return (
    <DashboardLayout>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2.5rem" }}>
        <div>
            <h2 style={{ fontSize: "2.2rem", fontWeight: 800, display: "flex", alignItems: "center", gap: "0.75rem", letterSpacing: "-0.03em", color: "var(--text-main)" }}>
            <Settings size={32} color="#3b82f6" /> Platform Configuration
            </h2>
            <p style={{ marginTop: "0.25rem", color: "var(--text-muted)", fontSize: "0.95rem" }}>Manage intelligence endpoints and API routing authentication.</p>
        </div>
      </div>
      
      <div className="glass-panel fade-up" style={{ width: "100%", padding: "3rem", marginBottom: "2rem", borderRadius: "24px", border: "1px solid rgba(255,255,255,0.4)", boxShadow: "0 10px 40px rgba(0,0,0,0.05)" }}>
        <div style={{ marginBottom: "2.5rem" }}>
            <h3 style={{ fontSize: "1.3rem", fontWeight: 700, marginBottom: "0.5rem", color: "var(--text-main)" }}>Inference Engine Selection</h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>Select the primary large language model provider to govern autonomous operations.</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", marginBottom: "2rem" }}>
             {["ollama", "custom"].map(engine => {
                 let Icon = engine === "ollama" ? HardDrive : Server;
                 const title = engine === "ollama" ? "Local Edge AI" : "Enterprise Cloud API";
                 return (
                 <label key={engine} style={{ 
                     padding: "1.5rem", border: llmConfig.engine === engine ? "2px solid #3b82f6" : "1px solid var(--border-subtle)", 
                     borderRadius: "12px", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "0.75rem",
                     background: llmConfig.engine === engine ? "rgba(59, 130, 246, 0.05)" : "transparent", transition: "all 0.2s",
                     boxShadow: llmConfig.engine === engine ? "0 8px 24px rgba(0,0,0,0.12)" : "none"
                 }}>
                     <input type="radio" value={engine} checked={llmConfig.engine === engine} onChange={(e) => setLlmConfig({...llmConfig, engine: e.target.value})} style={{ display: "none" }} />
                     <div style={{ display: "flex", justifyContent: "space-between", width: "100%" }}>
                         <Icon size={24} color={llmConfig.engine === engine ? "#3b82f6" : "var(--text-muted)"} />
                         {llmConfig.engine === engine && <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#3b82f6", boxShadow: "0 0 8px #3b82f6" }} />}
                     </div>
                     <span style={{ fontWeight: 600, color: llmConfig.engine === engine ? "#3b82f6" : "var(--text-body)", fontSize: "1.05rem" }}>{title}</span>
                 </label>
             )})}
        </div>
      </div>

      {/* 🟢 OLLAMA LOCAL MODEL STORE UI */}
      {llmConfig.engine === "ollama" && (
          <div className="glass-panel" style={{ width: "100%", padding: "3rem", marginBottom: "2rem", borderRadius: "24px", border: "1px solid rgba(16, 185, 129, 0.2)", background: "linear-gradient(145deg, #ffffff, rgba(16, 185, 129, 0.03))", boxShadow: "0 10px 40px rgba(16,185,129,0.05)", animation: "fadeUp 0.4s ease-out 0.1s forwards" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "2rem" }}>
                <div>
                    <h3 style={{ fontSize: "1.4rem", fontWeight: 800, color: "#10b981", display: "flex", alignItems: "center", gap: "0.6rem" }}>
                        <Database size={24} /> Local AI Model Hub
                    </h3>
                    <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "0.4rem" }}>Install, manage, and execute models directly on your hardware without terminal access.</p>
                </div>
                <div style={{ padding: "0.5rem 1rem", background: ollamaConnected ? "rgba(16, 185, 129, 0.1)" : "rgba(239, 68, 68, 0.1)", color: ollamaConnected ? "#10b981" : "#ef4444", borderRadius: "20px", fontSize: "0.8rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: ollamaConnected ? "#10b981" : "#ef4444", boxShadow: `0 0 8px ${ollamaConnected ? "#10b981" : "#ef4444"}` }} />
                    {ollamaConnected ? "Ollama Engine Online" : "Ollama Offline"}
                    {!ollamaConnected && (
                        <button 
                            onClick={startOllamaEngine} 
                            disabled={startingOllama}
                            style={{ marginLeft: "0.5rem", background: "#ef4444", color: "white", border: "none", padding: "0.2rem 0.6rem", borderRadius: "6px", fontSize: "0.7rem", cursor: "pointer", fontWeight: 700, boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }}
                        >
                            {startingOllama ? "Starting..." : "Start Engine"}
                        </button>
                    )}
                </div>
              </div>

              {/* RECOMMENDED MODEL STORE */}
              <div style={{ marginBottom: "2.5rem" }}>
                  <h4 style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--text-main)", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      Recommended Edge Models <span style={{ background: "linear-gradient(135deg, #3b82f6, #2563eb)", color: "white", padding: "0.2rem 0.6rem", borderRadius: "10px", fontSize: "0.75rem", boxShadow: "0 2px 8px rgba(59,130,246,0.3)" }}>PRO</span>
                  </h4>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "1.25rem" }}>
                      {RECOMMENDED_MODELS.map(rm => {
                          const isInstalled = installedModels.some(m => m.name === rm.id || m.name.startsWith(rm.id));
                          const pullTask = tasks.find(t => t.type === 'MODEL_DOWNLOAD' && t.title === rm.id && (t.status === 'RUNNING' || t.status === 'PENDING' || t.status === 'PAUSED'));
                          const isPulling = !!pullTask;
                          const pullStatus = pullTask?.data?.status || "Waiting...";
                          const pullProgress = pullTask?.progress || 0;
                          
                          return (
                              <div key={rm.id} style={{ padding: "1.25rem", borderRadius: "12px", border: "1px solid var(--border-subtle)", background: "rgba(0,0,0,0.02)", position: "relative", overflow: "hidden", display: "flex", flexDirection: "column" }}>
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                                      <span style={{ fontWeight: 800, fontSize: "1.05rem", color: "var(--text-main)" }}>{rm.name}</span>
                                      <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", background: "rgba(0,0,0,0.05)", padding: "0.2rem 0.5rem", borderRadius: "4px", fontWeight: 600 }}>{rm.size}</span>
                                  </div>
                                  <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "1rem", flex: 1, lineHeight: 1.5 }}>{rm.desc}</p>
                                  
                                  {isPulling ? (
                                      <div style={{ background: "rgba(59, 130, 246, 0.1)", borderRadius: "8px", padding: "0.75rem", fontSize: "0.8rem", border: "1px solid rgba(59, 130, 246, 0.2)" }}>
                                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem", color: "#3b82f6", fontWeight: 700 }}>
                                              <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "80%" }}>{pullStatus}</span>
                                              <span>{pullProgress}%</span>
                                          </div>
                                          <div style={{ width: "100%", height: "6px", background: "rgba(59, 130, 246, 0.2)", borderRadius: "3px", overflow: "hidden" }}>
                                              <div style={{ width: `${pullProgress}%`, height: "100%", background: "#3b82f6", transition: "width 0.2s" }} />
                                          </div>
                                      </div>
                                  ) : isInstalled ? (
                                      <button disabled style={{ width: "100%", padding: "0.6rem", background: "rgba(16, 185, 129, 0.1)", color: "#10b981", border: "1px solid rgba(16, 185, 129, 0.2)", borderRadius: "8px", fontWeight: 600, fontSize: "0.85rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.4rem" }}>
                                          <CheckCircle2 size={18} /> Installed & Ready
                                      </button>
                                  ) : (
                                      <button onClick={() => pullModel(rm.id)} disabled={isPulling || !ollamaConnected} style={{ width: "100%", padding: "0.6rem", background: "#3b82f6", color: "white", border: "none", borderRadius: "8px", fontWeight: 600, fontSize: "0.85rem", cursor: (isPulling || !ollamaConnected) ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.4rem", transition: "background 0.2s" }} onMouseOver={e => !isPulling && ollamaConnected && (e.currentTarget.style.background = "#2563eb")} onMouseOut={e => e.currentTarget.style.background = "#3b82f6"}>
                                          <Download size={18} /> Install Model
                                      </button>
                                  )}
                              </div>
                          );
                      })}
                  </div>
              </div>

              {/* INSTALLED MODELS MANAGER */}
              <div style={{ background: "white", borderRadius: "12px", border: "1px solid var(--border-subtle)", padding: "1.5rem" }}>
                  <h4 style={{ fontSize: "1rem", fontWeight: 700, color: "var(--text-main)", marginBottom: "1rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      Installed Local Models
                      <button onClick={fetchOllamaModels} style={{ background: "transparent", border: "none", color: "#3b82f6", fontSize: "0.8rem", cursor: "pointer", fontWeight: 600 }}>↻ Refresh</button>
                  </h4>
                  {installedModels.length === 0 ? (
                      <div style={{ padding: "2.5rem 2rem", textAlign: "center", border: "1px dashed var(--border-subtle)", borderRadius: "12px", color: "var(--text-muted)", background: "var(--bg-main)" }}>
                          <Database size={32} style={{ margin: "0 auto 0.5rem", opacity: 0.5 }} />
                          <div style={{ fontWeight: 600 }}>No models installed yet</div>
                          <div style={{ fontSize: "0.85rem", marginTop: "0.25rem" }}>Install a model from the Recommended Store above.</div>
                      </div>
                  ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                          {installedModels.map((model, idx) => {
                              const isActive = llmConfig.custom_model === model.name;
                              return (
                                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1rem 1.25rem", background: isActive ? "rgba(16, 185, 129, 0.05)" : "var(--bg-main)", border: `1px solid ${isActive ? 'rgba(16, 185, 129, 0.4)' : 'var(--border-subtle)'}`, borderRadius: "10px", transition: "all 0.2s" }}>
                                      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                                          <div style={{ width: 44, height: 44, borderRadius: "10px", background: isActive ? "#dcfce7" : "rgba(0,0,0,0.05)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                              <Server size={22} color={isActive ? "#16a34a" : "var(--text-muted)"} />
                                          </div>
                                          <div>
                                              <div style={{ fontWeight: 800, color: "var(--text-main)", fontSize: "1.05rem" }}>{model.name}</div>
                                              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.1rem" }}>Size: {(model.size / 1024 / 1024 / 1024).toFixed(1)} GB</div>
                                          </div>
                                      </div>
                                      <div style={{ display: "flex", gap: "0.75rem" }}>
                                          <button onClick={() => deleteModel(model.name)} style={{ padding: "0.6rem", background: "rgba(239, 68, 68, 0.1)", color: "#ef4444", border: "1px solid rgba(239, 68, 68, 0.2)", borderRadius: "8px", cursor: "pointer", transition: "all 0.2s" }} title="Delete Model" onMouseOver={e => e.currentTarget.style.background = "rgba(239, 68, 68, 0.2)"} onMouseOut={e => e.currentTarget.style.background = "rgba(239, 68, 68, 0.1)"}>
                                              <Trash2 size={18} />
                                          </button>
                                          {isActive ? (
                                              <div style={{ padding: "0.6rem 1.25rem", background: "#10b981", color: "white", border: "none", borderRadius: "8px", fontWeight: 700, fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.4rem", boxShadow: "0 2px 8px rgba(16,185,129,0.3)" }}>
                                                  <CheckCircle2 size={18} /> Active
                                              </div>
                                          ) : (
                                              <button onClick={() => activateOllamaModel(model.name)} style={{ padding: "0.6rem 1.25rem", background: "white", color: "#1e293b", border: "1px solid #cbd5e1", borderRadius: "8px", fontWeight: 700, fontSize: "0.85rem", cursor: "pointer", transition: "all 0.2s", display: "flex", alignItems: "center", gap: "0.4rem", boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }} onMouseOver={e => e.currentTarget.style.background = "#f8fafc"} onMouseOut={e => e.currentTarget.style.background = "white"}>
                                                  <Play size={18} /> Activate
                                              </button>
                                          )}
                                      </div>
                                  </div>
                              );
                          })}
                      </div>
                  )}
              </div>
          </div>
      )}

      {/* CLOUD API UI */}
      {llmConfig.engine === "custom" && (
          <div className="glass-panel" style={{ width: "100%", padding: "3rem", marginBottom: "2rem", borderRadius: "24px", border: "1px solid rgba(255,255,255,0.4)", boxShadow: "0 10px 40px rgba(0,0,0,0.05)", animation: "fadeUp 0.4s ease-out 0.2s forwards" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "2.5rem" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                          <div style={{ display: "flex", gap: "0.5rem", padding: "0.25rem", background: "rgba(0,0,0,0.05)", borderRadius: "8px", width: "fit-content" }}>
                            <button onClick={() => setCustomMode("api")} style={{ padding: "0.5rem 1rem", borderRadius: "6px", border: "none", cursor: "pointer", fontWeight: 600, fontSize: "0.9rem", background: customMode === "api" ? "white" : "transparent", color: customMode === "api" ? "var(--text-main)" : "var(--text-muted)", boxShadow: customMode === "api" ? "0 2px 4px rgba(0,0,0,0.05)" : "none", transition: "all 0.2s" }}>Cloud API</button>
                            <button onClick={() => setCustomMode("local")} style={{ padding: "0.5rem 1rem", borderRadius: "6px", border: "none", cursor: "pointer", fontWeight: 600, fontSize: "0.9rem", background: customMode === "local" ? "white" : "transparent", color: customMode === "local" ? "var(--text-main)" : "var(--text-muted)", boxShadow: customMode === "local" ? "0 2px 4px rgba(0,0,0,0.05)" : "none", transition: "all 0.2s" }}>Local LLM</button>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <label style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--text-body)" }}>{customMode === "api" ? "Cloud API URL" : "Local Inference Endpoint"}</label>
                            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", justifyContent: "flex-end" }}>
                              {customMode === "api" ? (
                                <>
                                  <button onClick={() => setLlmConfig({...llmConfig, custom_api_url: "https://api.openai.com/v1/chat/completions", custom_model: "gpt-4o"})} style={{ padding: "0.25rem 0.6rem", fontSize: "0.75rem", background: "#f1f5f9", color: "#475569", border: "1px solid #cbd5e1", borderRadius: "6px", cursor: "pointer", fontWeight: 600 }}>OpenAI</button>
                                  <button onClick={() => setLlmConfig({...llmConfig, custom_api_url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", custom_model: "gemini-1.5-pro-latest"})} style={{ padding: "0.25rem 0.6rem", fontSize: "0.75rem", background: "#f1f5f9", color: "#475569", border: "1px solid #cbd5e1", borderRadius: "6px", cursor: "pointer", fontWeight: 600 }}>Gemini</button>
                                  <button onClick={() => setLlmConfig({...llmConfig, custom_api_url: "https://api.anthropic.com/v1/messages", custom_model: "claude-3-opus-20240229"})} style={{ padding: "0.25rem 0.6rem", fontSize: "0.75rem", background: "#f1f5f9", color: "#475569", border: "1px solid #cbd5e1", borderRadius: "6px", cursor: "pointer", fontWeight: 600 }}>Claude</button>
                                  <button onClick={() => setLlmConfig({...llmConfig, custom_api_url: "https://api.groq.com/openai/v1/chat/completions", custom_model: "llama-3.1-8b-instant"})} style={{ padding: "0.25rem 0.6rem", fontSize: "0.75rem", background: "#f1f5f9", color: "#475569", border: "1px solid #cbd5e1", borderRadius: "6px", cursor: "pointer", fontWeight: 600 }}>Groq</button>
                                </>
                              ) : (
                                <>
                                  <button onClick={() => setLlmConfig({...llmConfig, custom_api_url: "http://localhost:11434/api/chat", custom_model: "qwen:0.5b"})} style={{ padding: "0.25rem 0.6rem", fontSize: "0.75rem", background: "#f1f5f9", color: "#475569", border: "1px solid #cbd5e1", borderRadius: "6px", cursor: "pointer", fontWeight: 600 }}>Ollama</button>
                                  <button onClick={() => setLlmConfig({...llmConfig, custom_api_url: "http://localhost:1234/v1/chat/completions", custom_model: "local-model"})} style={{ padding: "0.25rem 0.6rem", fontSize: "0.75rem", background: "#f1f5f9", color: "#475569", border: "1px solid #cbd5e1", borderRadius: "6px", cursor: "pointer", fontWeight: 600 }}>LM Studio</button>
                                  <button onClick={() => setLlmConfig({...llmConfig, custom_api_url: "http://localhost:8000/v1/chat/completions", custom_model: "vllm-model"})} style={{ padding: "0.25rem 0.6rem", fontSize: "0.75rem", background: "#f1f5f9", color: "#475569", border: "1px solid #cbd5e1", borderRadius: "6px", cursor: "pointer", fontWeight: 600 }}>vLLM</button>
                                </>
                              )}
                            </div>
                          </div>
                          <input type="text" value={llmConfig.custom_api_url || ""} onChange={(e) => setLlmConfig({...llmConfig, custom_api_url: e.target.value})} 
                                 style={{ width: "100%", padding: "1rem", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "rgba(0,0,0,0.02)", color: "var(--text-main)", outline: "none", fontSize: "0.95rem", fontFamily: "monospace" }} />
                       </div>
                  
                  {customMode === "api" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <label style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--text-body)", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                                  <Key size={16} color="var(--text-muted)" /> Authentication Provisioning
                              </label>
                              <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Supports Multiple Failover Keys</span>
                          </div>
                          
                          {apiKeys.map((key, idx) => (
                              <div key={idx} style={{ display: "flex", gap: "0.75rem" }}>
                                  <input 
                                      type="password" 
                                      placeholder="sk-..."
                                      value={key} 
                                      onChange={(e) => handleKeyChange(idx, e.target.value)} 
                                      style={{ flex: 1, padding: "1rem", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "rgba(0,0,0,0.02)", color: "var(--text-main)", outline: "none", fontSize: "0.95rem", fontFamily: "monospace", letterSpacing: "2px" }} 
                                  />
                                  <button 
                                      onClick={() => removeKeyRow(idx)}
                                      disabled={apiKeys.length === 1}
                                      style={{ padding: "0 1.25rem", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "transparent", color: apiKeys.length === 1 ? "var(--border-subtle)" : "var(--status-danger)", cursor: apiKeys.length === 1 ? "not-allowed" : "pointer", display: "grid", placeItems: "center", transition: "all 0.2s" }}
                                  >
                                      <Trash2 size={18} />
                                  </button>
                              </div>
                          ))}
                          
                          <button 
                              onClick={addKeyRow}
                              style={{ alignSelf: "flex-start", display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.5rem 1rem", marginTop: "0.25rem", borderRadius: "6px", border: "1px dashed var(--border-subtle)", background: "transparent", color: "var(--text-muted)", fontSize: "0.85rem", cursor: "pointer", transition: "all 0.2s", fontWeight: 600 }}
                          >
                              <Plus size={16} /> Add Failover Token
                          </button>
                      </div>
                  )}

                  <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                      <label style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--text-body)" }}>Model Identifier</label>
                      <input type="text" value={llmConfig.custom_model || ""} onChange={(e) => setLlmConfig({...llmConfig, custom_model: e.target.value})} 
                             style={{ width: "100%", padding: "1rem", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "rgba(0,0,0,0.02)", color: "var(--text-main)", outline: "none", fontSize: "0.95rem", fontFamily: "monospace" }} />
                  </div>
              </div>
          </div>
      )}

      <div className="glass-panel" style={{ width: "100%", padding: "2.5rem 3rem", marginBottom: "4rem", borderRadius: "24px", border: "1px solid rgba(255,255,255,0.4)", boxShadow: "0 10px 40px rgba(0,0,0,0.05)", animation: "fadeUp 0.4s ease-out 0.3s forwards" }}>
          {testResult && (
              <div style={{ padding: "1.25rem 1.5rem", borderRadius: "12px", marginBottom: "2rem", display: "flex", alignItems: "center", gap: "1rem", background: testResult.success ? "rgba(16, 185, 129, 0.08)" : "rgba(239, 68, 68, 0.08)", border: `1px solid ${testResult.success ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`, color: testResult.success ? "#059669" : "#dc2626", boxShadow: "0 4px 12px rgba(0,0,0,0.03)" }}>
                  {testResult.success ? <CheckCircle2 size={24} /> : <XCircle size={24} />}
                  <span style={{ fontSize: "1rem", fontWeight: 700 }}>{testResult.message}</span>
              </div>
          )}

          <div style={{ display: "flex", gap: "1.5rem" }}>
              <button onClick={testConnection} disabled={testing} style={{ padding: "1rem 2rem", borderRadius: "12px", border: "1px solid rgba(0,0,0,0.1)", background: "white", color: "var(--text-main)", fontWeight: 700, fontSize: "1rem", cursor: testing ? "wait" : "pointer", display: "flex", alignItems: "center", gap: "0.6rem", transition: "all 0.2s", boxShadow: "0 2px 8px rgba(0,0,0,0.04)" }} onMouseOver={(e) => !testing && (e.currentTarget.style.transform = 'translateY(-2px)', e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.08)')} onMouseOut={(e) => !testing && (e.currentTarget.style.transform = 'translateY(0)', e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)')}>
                  <Activity size={20} color="#3b82f6" /> {testing ? "Verifying Engine..." : "Test Connection"}
              </button>
              <button onClick={saveSettings} disabled={saving} style={{ padding: "1rem 2.5rem", borderRadius: "12px", background: "linear-gradient(135deg, #0f172a, #1e293b)", color: "#ffffff", border: "none", fontWeight: 800, fontSize: "1rem", cursor: saving ? "wait" : "pointer", display: "flex", alignItems: "center", gap: "0.6rem", boxShadow: "0 8px 24px rgba(15, 23, 42, 0.25)", transition: "all 0.2s" }} onMouseOver={(e) => !saving && (e.currentTarget.style.transform = 'translateY(-2px)', e.currentTarget.style.boxShadow = '0 12px 32px rgba(15, 23, 42, 0.35)')} onMouseOut={(e) => !saving && (e.currentTarget.style.transform = 'translateY(0)', e.currentTarget.style.boxShadow = '0 8px 24px rgba(15, 23, 42, 0.25)')}>
                  <Save size={20} /> {saving ? "Committing..." : "Save Configuration"}
              </button>
          </div>
      </div>
    </DashboardLayout>
  );
}
