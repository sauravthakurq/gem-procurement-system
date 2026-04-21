"use client";
import React, { useEffect, useRef, useState } from "react";
import { useTaskStore, AppTask } from "@/store/useTaskStore";
import { Download, FileText, XCircle, CheckCircle2, Loader2, PauseCircle, PlayCircle, AlertTriangle } from "lucide-react";
import { getFileFromDB, removeFileFromDB } from "@/utils/indexedDb";

export function GlobalTaskRunner() {
  const { tasks, updateTask, removeTask } = useTaskStore();
  const activeStreams = useRef<Set<string>>(new Set());
  const abortControllers = useRef<Map<string, AbortController>>(new Map());

  // Handle Internet Connectivity auto-pause
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // When offline, pause everything that is RUNNING
  useEffect(() => {
    if (!isOnline) {
      tasks.forEach(task => {
        if (task.status === "RUNNING") {
          updateTask(task.id, { status: "PAUSED", data: { ...task.data, error: "Network Lost. Auto-Paused." } });
          const controller = abortControllers.current.get(task.id);
          if (controller) {
            controller.abort();
            abortControllers.current.delete(task.id);
          }
          activeStreams.current.delete(task.id);
        }
      });
    } else {
      // If we come back online, resume paused tasks
      tasks.forEach(task => {
        if (task.status === "PAUSED" && task.data?.error?.includes("Network Lost")) {
          updateTask(task.id, { status: "RUNNING", data: { ...task.data, error: undefined } });
        }
      });
    }
  }, [isOnline]);

  useEffect(() => {
    // Process RUNNING or PENDING tasks that aren't actively being tracked
    tasks.forEach(task => {
      if ((task.status === "RUNNING" || task.status === "PENDING") && !activeStreams.current.has(task.id)) {
        activeStreams.current.add(task.id);
        if (task.status === "PENDING") {
          updateTask(task.id, { status: "RUNNING" });
        }
        
        const controller = new AbortController();
        abortControllers.current.set(task.id, controller);

        if (task.type === "MODEL_DOWNLOAD") {
          runModelDownload(task, controller);
        } else if (task.type === "PDF_REPORT") {
          runPdfReport(task, controller);
        }
      }
    });

    // Cleanup cancelled/completed tasks from refs
    activeStreams.current.forEach(id => {
      const task = tasks.find(t => t.id === id);
      if (!task || task.status === "COMPLETED" || task.status === "ERROR" || task.status === "PAUSED") {
        activeStreams.current.delete(id);
        const controller = abortControllers.current.get(id);
        if (controller) {
          controller.abort();
          abortControllers.current.delete(id);
        }
      }
    });
  }, [tasks]);

  const runModelDownload = async (task: AppTask, controller: AbortController) => {
    try {
      const res = await fetch("http://localhost:11434/api/pull", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: task.title }),
        signal: controller.signal
      });

      if (!res.body) throw new Error("No response body");
      const reader = res.body.getReader();
      const decoder = new TextDecoder("utf-8");

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunks = decoder.decode(value).trim().split('\n');
        for (const chunk of chunks) {
          if (!chunk) continue;
          try {
            const data = JSON.parse(chunk);
            let progress = task.progress;
            if (data.total && data.completed) {
              progress = Math.round((data.completed / data.total) * 100);
            }
            updateTask(task.id, { 
              progress,
              data: { status: data.status, completed: data.completed, total: data.total }
            });
            if (data.status === "success") {
                updateTask(task.id, { status: "COMPLETED", progress: 100 });
                return;
            }
          } catch(e) {}
        }
      }
      updateTask(task.id, { status: "COMPLETED", progress: 100 });
    } catch (err: any) {
      if (err.name === 'AbortError') return; // Cancelled
      updateTask(task.id, { status: "ERROR", data: { error: err.message } });
    }
  };

  const runPdfReport = async (task: AppTask, controller: AbortController) => {
      try {
          let fileToUpload = task.data?.file;

          // If file is missing in memory (refreshed page), try IndexedDB
          if (!fileToUpload || (typeof fileToUpload === 'object' && Object.keys(fileToUpload).length === 0)) {
             fileToUpload = await getFileFromDB(task.id);
          }

          if (!fileToUpload) {
              throw new Error("Cannot resume document process: File not found in memory or IndexedDB.");
          }

          const formData = new FormData();
          formData.append("file", fileToUpload);
          formData.append("resource_type", "bid_document");
          formData.append("resource_id", task.id);
          formData.append("context", "government procurement document");

          const res = await fetch("http://localhost:8000/api/v1/documents/upload/stream", {
            method: "POST",
            body: formData,
            signal: controller.signal
          });

          const reader = res.body!.getReader();
          const decoder = new TextDecoder("utf-8");

          let buffer = "";
          let currentStep = 0;
          const totalSteps = 7;

          const AGENT_NAMES = [
            "Vendor Scanner", "Bid Evaluator", "Fraud Detector",
            "Fair Price AI", "Compliance Auditor", "RA Monitor", "Audit Engine"
          ];
          let currentStatuses = AGENT_NAMES.map(name => ({
            name, task: "Queued...", result: "", success: false, done: false
          }));

          updateTask(task.id, {
             data: { ...task.data, agentStatuses: currentStatuses, loadingStep: 0 }
          });

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const parts = buffer.split('\n\n');
            buffer = parts.pop() || "";

            for (const part of parts) {
              const line = part.split('\n').find(l => l.startsWith('data: '));
              if (line) {
                try {
                  const data = JSON.parse(line.substring(6));

                  if (data.error) {
                      throw new Error(data.error);
                  }

                  if (data.step === 'agent_start') {
                      currentStep++;
                      const agentPrefix = data.agent.split('_')[0].toLowerCase();
                      const agentIdx = AGENT_NAMES.findIndex(a => a.toLowerCase().includes(agentPrefix));
                      if (agentIdx !== -1) {
                          currentStatuses = [...currentStatuses];
                          currentStatuses[agentIdx] = { ...currentStatuses[agentIdx], task: `Analyzing...` };
                      }
                      updateTask(task.id, { 
                          progress: Math.round((currentStep / totalSteps) * 100),
                          data: { ...task.data, status: `Running: ${data.agent}`, agentStatuses: currentStatuses, loadingStep: agentIdx !== -1 ? agentIdx : currentStep }
                      });
                  } else if (data.step === 'agent_done') {
                      const aData = data.data;
                      const agentPrefix = data.agent.split('_')[0].toLowerCase();
                      const idx = currentStatuses.findIndex(a => a.name.toLowerCase().includes(agentPrefix));
                      if (idx !== -1) {
                          currentStatuses = [...currentStatuses];
                          currentStatuses[idx] = {
                              ...currentStatuses[idx],
                              task: "Complete",
                              result: typeof aData.summary === "string" ? aData.summary.slice(0, 80) : `Score: ${aData.score}/100`,
                              success: aData.status === "success" || aData.status === "clear",
                              done: true,
                          };
                          updateTask(task.id, {
                              data: { ...task.data, agentStatuses: currentStatuses }
                          });
                      }
                  } else if (data.step === 'complete') {
                      updateTask(task.id, { 
                          progress: 100, 
                          status: "COMPLETED",
                          data: { ...task.data, result: data.data, status: "Done", agentStatuses: currentStatuses }
                      });
                      sessionStorage.setItem("gem_analysis_result", JSON.stringify(data.data));
                      // Cleanup IndexedDB
                      removeFileFromDB(task.id);
                      return;
                  }
                } catch (e) {}
              }
            }
          }
      } catch (err: any) {
          if (err.name === 'AbortError') return;
          updateTask(task.id, { status: "ERROR", data: { ...task.data, error: err.message } });
          // Optional: keep file in DB for retries, or remove it. Let's keep it for retries.
      }
  };

  const handleCancel = (id: string) => {
    const controller = abortControllers.current.get(id);
    if (controller) {
        controller.abort();
    }
    removeTask(id);
    removeFileFromDB(id);
  };

  const handlePauseResume = (task: AppTask) => {
    if (task.status === "RUNNING") {
        updateTask(task.id, { status: "PAUSED" });
    } else if (task.status === "PAUSED") {
        updateTask(task.id, { status: "RUNNING" });
    }
  };

  if (tasks.length === 0) return null;

  return (
    <div style={{ position: "fixed", bottom: "24px", right: "24px", zIndex: 9999, display: "flex", flexDirection: "column", gap: "12px", maxWidth: "380px" }}>
      {tasks.map(task => {
        const isError = task.status === "ERROR";
        const isComplete = task.status === "COMPLETED";
        const isPaused = task.status === "PAUSED";
        
        return (
          <div key={task.id} className="fade-up" style={{
            background: "rgba(255, 255, 255, 0.95)",
            backdropFilter: "blur(12px)",
            borderRadius: "16px",
            border: `1px solid ${isError ? 'rgba(239,68,68,0.3)' : isComplete ? 'rgba(16,185,129,0.3)' : 'rgba(59,130,246,0.3)'}`,
            boxShadow: "0 10px 40px rgba(0,0,0,0.1)",
            padding: "16px",
            width: "320px",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            overflow: "hidden",
            position: "relative"
          }}>
            {/* Progress Background */}
            <div style={{ position: "absolute", top: 0, left: 0, height: "100%", width: `${task.progress}%`, background: isComplete ? "rgba(16,185,129,0.05)" : isError ? "rgba(239,68,68,0.05)" : "rgba(59,130,246,0.05)", zIndex: 0, transition: "width 0.3s ease" }} />
            
            <div style={{ position: "relative", zIndex: 1, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                <div style={{ background: isError ? "#fef2f2" : isComplete ? "#dcfce7" : "#eff6ff", padding: "8px", borderRadius: "10px", color: isError ? "#ef4444" : isComplete ? "#10b981" : "#3b82f6" }}>
                  {task.type === "MODEL_DOWNLOAD" ? <Download size={20} /> : <FileText size={20} />}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "#0f172a", maxWidth: "160px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {task.title}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "2px", display: "flex", alignItems: "center", gap: "4px" }}>
                    {isComplete ? "Completed" : isError ? "Failed" : isPaused ? "Paused" : "Processing"}
                    {(!isComplete && !isError && !isPaused) && <Loader2 size={12} className="lucide-spin" />}
                  </div>
                </div>
              </div>
              <div style={{ fontSize: "0.9rem", fontWeight: 800, color: isComplete ? "#10b981" : isError ? "#ef4444" : "#3b82f6" }}>
                {task.progress}%
              </div>
            </div>

            <div style={{ position: "relative", zIndex: 1, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
               <div style={{ fontSize: "0.75rem", color: isError ? "#ef4444" : "#64748b", maxWidth: "200px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {isError ? task.data?.error : isPaused ? task.data?.error || "User paused" : task.data?.status || "Waiting..."}
               </div>
               
               <div style={{ display: "flex", gap: "6px" }}>
                  {!isComplete && !isError && (
                      <button onClick={() => handlePauseResume(task)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}>
                          {isPaused ? <PlayCircle size={18} /> : <PauseCircle size={18} />}
                      </button>
                  )}
                  <button onClick={() => handleCancel(task.id)} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}>
                      <XCircle size={18} />
                  </button>
               </div>
            </div>

            {/* Sub-Progress Bar */}
            <div style={{ width: "100%", height: "4px", background: "rgba(0,0,0,0.05)", borderRadius: "2px", overflow: "hidden" }}>
              <div style={{ width: `${task.progress}%`, height: "100%", background: isComplete ? "#10b981" : isError ? "#ef4444" : "#3b82f6", transition: "width 0.3s ease" }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
