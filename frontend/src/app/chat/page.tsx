"use client";

import React, { useState, useRef, useEffect } from 'react';
import {
  Plus, ArrowUp, Paperclip, Mic, Volume2, Square, Copy, RefreshCw, FileText as FileTextIcon, 
  PanelLeft, Landmark, Briefcase, Sun, Moon, Info, Users, ArrowLeft, Loader2, MessageSquare
} from 'lucide-react';
import { DashboardLayout } from '@/components/Sidebar';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const API_BASE = "http://localhost:8000/api/v1";

interface ChatSession {
  id: string;
  timestamp: number;
  title: string;
  messages: any[];
}

export default function GeMChat() {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [showGemInfo, setShowGemInfo] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [playingMsgIndex, setPlayingMsgIndex] = useState<number | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
  let recognition: any = null;

  if (typeof window !== 'undefined') {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-IN';
    }
  }

  // Load from LocalStorage
  useEffect(() => {
    const saved = localStorage.getItem("gem_chat_sessions");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSessions(parsed);
        if (parsed.length > 0) {
          setActiveSessionId(parsed[0].id);
          setMessages(parsed[0].messages);
        } else {
          startNewChat();
        }
      } catch (e) {
        startNewChat();
      }
    } else {
      startNewChat();
    }
    
    // Load theme
    const theme = localStorage.getItem("gem_theme");
    if (theme === "dark") setIsDarkMode(true);
  }, []);

  // Save to LocalStorage whenever messages change
  useEffect(() => {
    if (!activeSessionId) return;
    setSessions(prev => {
      const updated = prev.map(s => {
        if (s.id === activeSessionId) {
          const title = s.title === "New Chat" && messages.length > 0 
            ? messages.find(m => m.role === 'user')?.content.slice(0, 30) + "..." 
            : s.title;
          return { ...s, messages, title: title || "New Chat" };
        }
        return s;
      });
      localStorage.setItem("gem_chat_sessions", JSON.stringify(updated));
      return updated;
    });
  }, [messages, activeSessionId]);

  const theme = {
    bgMain: isDarkMode ? 'bg-[#000000]' : 'bg-[#ffffff]',
    bgSidebar: isDarkMode ? 'bg-[#0a0a0a]' : 'bg-[#f9f9f9]',
    bgCard: isDarkMode ? 'bg-[#0a0a0a]/50' : 'bg-white',
    bgCardHover: isDarkMode ? 'hover:bg-[#1c1c1e]' : 'hover:bg-gray-50',
    bgInput: isDarkMode ? 'bg-[#1c1c1e]/80' : 'bg-white/80',
    bgUserBubble: isDarkMode ? 'bg-[#2c2c2e]' : 'bg-[#007AFF]',
    textMain: isDarkMode ? 'text-white' : 'text-gray-900',
    textMuted: isDarkMode ? 'text-gray-500' : 'text-gray-500',
    textUserBubble: isDarkMode ? 'text-white' : 'text-white',
    border: isDarkMode ? 'border-[#1c1c1e]' : 'border-gray-200',
    borderInput: isDarkMode ? 'border-[#2c2c2e]' : 'border-gray-300',
    iconColor: isDarkMode ? 'text-gray-400' : 'text-gray-600',
    shadow: isDarkMode ? 'shadow-[0_10px_40px_rgba(0,0,0,0.4)]' : 'shadow-[0_10px_40px_rgba(0,0,0,0.08)]'
  };

  const scrollToBottom = () => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  useEffect(() => scrollToBottom(), [messages, isTyping, showGemInfo]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const startNewChat = () => {
    const id = Date.now().toString();
    const newSession = { id, timestamp: Date.now(), title: "New Chat", messages: [] };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(id);
    setMessages([]);
    setShowGemInfo(false);
  };

  const loadSession = (id: string) => {
    const session = sessions.find(s => s.id === id);
    if (session) {
      setActiveSessionId(id);
      setMessages(session.messages);
      setShowGemInfo(false);
    }
  };

  const toggleTheme = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    localStorage.setItem("gem_theme", newMode ? "dark" : "light");
  };

  const handleSend = async (forcedText: string | null = null, isRetry: boolean = false) => {
    const textToSend = forcedText || input;
    if (!textToSend.trim() && !forcedText && !isRetry) return;

    if (showGemInfo) setShowGemInfo(false);

    let newMessages = [...messages];
    
    if (!isRetry) {
      newMessages = [...messages, { role: 'user', content: textToSend.trim() }];
      setMessages(newMessages);
      if (!forcedText) setInput('');
    }

    setIsTyping(true);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    try {
      const aiPrompt = uploadedFiles.length > 0 && !isRetry
        ? `[Uploaded Context]\n${uploadedFiles.map(f => `File: ${f.name}\nContent:\n${f.text}`).join('\n\n')}\n\nUser Question: ${textToSend.trim()}`
        : textToSend.trim();

      const reqMessages = isRetry ? messages : [...messages, { role: 'user', content: aiPrompt }];

      const res = await fetch(`${API_BASE}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: reqMessages })
      });
      const data = await res.json();
      if (data.status === "success") {
        setMessages([...newMessages, data.message]);
        setUploadedFiles([]); // Clear chips after send
      } else {
        setMessages([...newMessages, { role: "assistant", content: `Error: ${data.message?.content || data.message}` }]);
      }
    } catch (err) {
      setMessages([...newMessages, { role: "assistant", content: "Connection failed. Check if local LLM or API is running." }]);
    }
    setIsTyping(false);
  };

  const handleRetry = () => {
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
    if (lastUserMsg) {
      handleSend(lastUserMsg.content, true);
    }
  };

  const toggleListen = () => {
    if (isListening) {
      recognition?.stop();
      setIsListening(false);
    } else if (recognition) {
      recognition.start();
      setIsListening(true);
      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            setInput(prev => prev + event.results[i][0].transcript + ' ');
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
      };
      recognition.onend = () => {
        setIsListening(false);
      };
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API_BASE}/chat/upload`, {
        method: "POST",
        body: formData
      });
      const data = await res.json();

      if (data.status === "success") {
        setUploadedFiles(prev => [...prev, { name: file.name, text: data.extracted_text }]);
      } else {
        setMessages(prev => [...prev, { role: "assistant", content: `Failed to extract text from file: ${data.message}` }]);
      }
    } catch (err) {
      setMessages(prev => [...prev, { role: "assistant", content: `Error uploading file.` }]);
    }

    setIsUploading(false);
    e.target.value = '';
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const suggestPrompt = (text: string) => {
    setInput(text);
    if (textareaRef.current) textareaRef.current.focus();
  };

  // Message Actions
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const exportToPDF = (text: string) => {
    const printWindow = window.open('', '', 'height=600,width=800');
    if (!printWindow) return;
    printWindow.document.write('<html><head><title>GeM AI Chat Export</title>');
    printWindow.document.write('<style>body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; padding: 2rem; color: #333; max-width: 800px; margin: 0 auto; } pre { background: #f4f4f4; padding: 1rem; border-radius: 8px; white-space: pre-wrap; font-family: monospace; font-size: 14px; } h1, h2, h3 { color: #111; }</style>');
    printWindow.document.write('</head><body>');
    printWindow.document.write(`<h2>GeM AI Output</h2>`);
    printWindow.document.write(`<div style="white-space: pre-wrap;">${text.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div>`);
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  };

  const toggleTTS = (text: string, index: number) => {
    if (!synth) return;
    if (playingMsgIndex === index) {
      synth.cancel();
      setPlayingMsgIndex(null);
    } else {
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-IN';
      utterance.rate = 1.0;
      utterance.onend = () => setPlayingMsgIndex(null);
      synth.speak(utterance);
      setPlayingMsgIndex(index);
    }
  };

  return (
    <DashboardLayout>
      <div className={`flex w-full h-[calc(100vh-2rem)] rounded-2xl overflow-hidden border ${theme.border} ${theme.bgMain} ${theme.textMain} font-sans shadow-xl relative`}>

        {/* Sidebar */}
        <div className={`relative z-20 h-full flex flex-col flex-shrink-0 transition-all duration-300 ease-in-out ${isSidebarOpen ? 'w-[280px]' : 'w-0 hidden'} ${theme.bgSidebar} ${theme.border} border-r`}>
          <div className="flex items-center justify-between p-3 mt-2">
            <button className={`flex items-center ${theme.bgCardHover} p-2.5 rounded-xl transition-colors group`} onClick={() => setIsSidebarOpen(false)}>
              <PanelLeft className={`w-5 h-5 ${theme.iconColor} group-hover:${theme.textMain}`} strokeWidth={1.75} />
            </button>
            <button className={`flex items-center ${theme.bgCardHover} p-2.5 rounded-xl transition-colors group`} onClick={startNewChat} title="New Chat">
              <Plus className={`w-5 h-5 ${theme.iconColor} group-hover:${theme.textMain}`} strokeWidth={1.75} />
            </button>
          </div>

          <div className="px-3 mt-2">
            <button onClick={() => setShowGemInfo(true)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl ${isDarkMode ? 'bg-blue-600/10 hover:bg-blue-600/20 text-blue-400' : 'bg-blue-50 hover:bg-blue-100 text-blue-600'} transition-all duration-200 border border-transparent font-medium`}>
              <Info className="w-5 h-5" strokeWidth={1.75} />
              Know about GeM
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-2 space-y-6 text-sm scrollbar-thin mt-4">
            <div>
              <h3 className={`text-xs ${theme.textMuted} font-medium px-3 pb-2`}>Recent Chats</h3>
              <div className="space-y-0.5">
                {sessions.map(s => (
                  <button 
                    key={s.id} 
                    onClick={() => loadSession(s.id)}
                    className={`w-full text-left truncate flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors ${activeSessionId === s.id ? (isDarkMode ? 'bg-[#1c1c1e] text-white font-medium' : 'bg-gray-100 text-gray-900 font-medium') : `${theme.bgCardHover} ${theme.textMuted}`}`}
                  >
                    <MessageSquare className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{s.title}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className={`p-4 border-t ${theme.border} ${theme.bgSidebar} flex flex-col gap-2`}>
            <div className="flex items-center justify-between px-1 mb-2">
              <span className={`text-xs font-medium ${theme.textMuted}`}>Theme</span>
              <button onClick={toggleTheme} className={`p-1.5 rounded-lg ${theme.bgCardHover} transition-colors`}>
                {isDarkMode ? <Sun className="w-4 h-4 text-yellow-400" strokeWidth={1.75} /> : <Moon className="w-4 h-4 text-blue-600" strokeWidth={1.75} />}
              </button>
            </div>
            <button className={`flex items-center w-full gap-3 p-2.5 rounded-xl ${theme.bgCardHover} transition-colors`}>
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-indigo-800 flex items-center justify-center text-white font-medium text-sm shadow-sm">G</div>
              <div className={`flex-1 text-left text-sm font-medium ${theme.textMain} truncate`}>GeM Officer</div>
            </button>
          </div>
        </div>

        {/* Main Area */}
        <div className="flex-1 flex flex-col h-full relative min-w-0">
          <div className={`flex items-center justify-between p-3 absolute top-0 left-0 right-0 z-10 ${isDarkMode ? 'bg-black/50' : 'bg-white/70'} backdrop-blur-xl border-b border-transparent transition-colors duration-300`}>
            <div className="flex items-center gap-2">
              {!isSidebarOpen && (
                <button className={`p-2.5 rounded-xl ${theme.bgCardHover} transition-colors`} onClick={() => setIsSidebarOpen(true)}>
                  <PanelLeft className={`w-5 h-5 ${theme.iconColor}`} strokeWidth={1.75} />
                </button>
              )}
              <button className={`flex items-center gap-2 text-lg font-medium ${theme.textMain} ${theme.bgCardHover} px-4 py-2 rounded-xl transition-colors group`}>
                GeM AI
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pt-20 pb-40 px-4 md:px-0 scrollbar-thin">
            {showGemInfo ? (
              <div className="max-w-4xl mx-auto px-4 py-8 animate-in slide-in-from-bottom-8 fade-in duration-500">
                <button onClick={() => setShowGemInfo(false)} className={`flex items-center gap-2 mb-8 ${theme.textMuted} hover:${theme.textMain} transition-colors font-medium`}>
                  <ArrowLeft className="w-5 h-5" strokeWidth={1.75} /> Back to Chat
                </button>
                <div className="flex flex-col items-center text-center mb-16">
                  <div className={`w-24 h-24 rounded-[2rem] ${isDarkMode ? 'bg-gradient-to-br from-gray-800 to-black border-gray-700' : 'bg-gradient-to-br from-blue-50 to-white border-blue-100'} border shadow-2xl flex items-center justify-center mb-8`}>
                    <Landmark className={`w-12 h-12 ${isDarkMode ? 'text-white' : 'text-blue-600'}`} strokeWidth={1.75} />
                  </div>
                  <h1 className="text-4xl md:text-5xl font-bold mb-4 tracking-tight">Government e-Marketplace</h1>
                  <p className={`text-lg md:text-xl ${theme.textMuted} max-w-2xl leading-relaxed`}>
                    The National Public Procurement Portal powered by advanced localized LLM Intelligence.
                  </p>
                </div>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full max-w-3xl mx-auto animate-in fade-in duration-500">
                <div className={`w-16 h-16 rounded-[1.2rem] ${isDarkMode ? 'bg-gradient-to-b from-[#1c1c1e] to-black border-[#2c2c2e]' : 'bg-white border-gray-200'} border shadow-xl flex items-center justify-center mb-6`}>
                  <Landmark className={`w-8 h-8 ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`} strokeWidth={1.5} />
                </div>
                <h1 className={`text-3xl font-medium mb-10 text-center tracking-tight ${isDarkMode ? '!text-white' : '!text-gray-900'}`}>How can I help you today?</h1>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl px-4">
                  <button onClick={() => suggestPrompt("Analyze the compliance of a tender document")} className={`flex flex-col text-left p-5 rounded-2xl border ${theme.borderInput} ${theme.bgCard} ${theme.bgCardHover} transition-all duration-300 group shadow-sm hover:-translate-y-0.5`}>
                    <div className={`flex items-center gap-2 text-sm font-medium mb-2 ${isDarkMode ? '!text-white' : theme.textMain}`}><Briefcase className="w-5 h-5 text-blue-500" strokeWidth={1.75} /> Compliance Check</div>
                    <div className={`text-sm ${theme.textMuted}`}>Verify local PDF policies against GeM guidelines.</div>
                  </button>
                  <button onClick={() => suggestPrompt("How do I onboard a new vendor?")} className={`flex flex-col text-left p-5 rounded-2xl border ${theme.borderInput} ${theme.bgCard} ${theme.bgCardHover} transition-all duration-300 group shadow-sm hover:-translate-y-0.5`}>
                    <div className={`flex items-center gap-2 text-sm font-medium mb-2 ${isDarkMode ? '!text-white' : theme.textMain}`}><Users className="w-5 h-5 text-green-500" strokeWidth={1.75} /> Vendor Onboarding</div>
                    <div className={`text-sm ${theme.textMuted}`}>Steps for creating a successful seller profile.</div>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col w-full max-w-3xl mx-auto space-y-6">
                {messages.map((msg, idx) => (
                  <div key={idx} className={`flex w-full flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      {msg.role === 'assistant' && (
                        <div className={`w-8 h-8 rounded-full ${isDarkMode ? 'bg-white text-black' : 'bg-gray-900 text-white'} flex items-center justify-center shrink-0 mr-4 mt-1 shadow-md`}>
                          <Landmark className="w-4 h-4" strokeWidth={1.75} />
                        </div>
                      )}
                      <div className={`max-w-[85%] md:max-w-[75%] px-5 py-3.5 text-[15.5px] leading-relaxed shadow-sm ${msg.role === 'user' ? `${theme.bgUserBubble} ${theme.textUserBubble} rounded-3xl rounded-tr-sm` : `${theme.textMain} rounded-3xl ${isDarkMode ? '' : 'bg-gray-100/50 border border-gray-100'}`}`}>
                        {msg.role === 'user' ? (
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        ) : (
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                              table: ({node, ...props}: any) => <div className="overflow-x-auto my-4 rounded-lg"><table className={`min-w-full text-sm border-collapse border ${isDarkMode ? 'border-gray-700' : 'border-gray-300'}`} {...props} /></div>,
                              th: ({node, ...props}: any) => <th className={`px-4 py-2 border ${isDarkMode ? 'border-gray-700 bg-gray-800' : 'border-gray-300 bg-gray-50'} font-semibold text-left`} {...props} />,
                              td: ({node, ...props}: any) => <td className={`px-4 py-2 border ${isDarkMode ? 'border-gray-700' : 'border-gray-300'}`} {...props} />,
                              p: ({node, ...props}: any) => <p className="mb-3 last:mb-0 whitespace-pre-wrap" {...props} />,
                              ul: ({node, ...props}: any) => <ul className="list-disc pl-5 mb-3 space-y-1" {...props} />,
                              ol: ({node, ...props}: any) => <ol className="list-decimal pl-5 mb-3 space-y-1" {...props} />,
                              li: ({node, ...props}: any) => <li className="" {...props} />,
                              h1: ({node, ...props}: any) => <h1 className="text-xl font-bold mb-3 mt-5" {...props} />,
                              h2: ({node, ...props}: any) => <h2 className="text-lg font-bold mb-3 mt-5" {...props} />,
                              h3: ({node, ...props}: any) => <h3 className="text-base font-bold mb-2 mt-4" {...props} />,
                              strong: ({node, ...props}: any) => <strong className={`font-bold ${isDarkMode ? 'text-white' : 'text-black'}`} {...props} />,
                            }}
                          >
                            {msg.content}
                          </ReactMarkdown>
                        )}
                      </div>
                    </div>
                    {/* Message Actions for Assistant */}
                    {msg.role === 'assistant' && (
                      <div className="flex items-center gap-1 ml-12 mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity hover:opacity-100" style={{ opacity: 1 }}>
                        <button onClick={() => toggleTTS(msg.content, idx)} className={`p-1.5 rounded-md ${theme.iconColor} hover:${theme.textMain} ${theme.bgCardHover} transition-all active:scale-95`} title="Listen">
                          {playingMsgIndex === idx ? <Square className="w-4 h-4" strokeWidth={1.75} /> : <Volume2 className="w-4 h-4" strokeWidth={1.75} />}
                        </button>
                        <button onClick={() => copyToClipboard(msg.content)} className={`p-1.5 rounded-md ${theme.iconColor} hover:${theme.textMain} ${theme.bgCardHover} transition-all active:scale-95`} title="Copy">
                          <Copy className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                        {idx === messages.length - 1 && (
                          <button onClick={handleRetry} className={`p-1.5 rounded-md ${theme.iconColor} hover:${theme.textMain} ${theme.bgCardHover} transition-all active:scale-95`} title="Regenerate">
                            <RefreshCw className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                        )}
                        <button onClick={() => exportToPDF(msg.content)} className={`p-1.5 rounded-md ${theme.iconColor} hover:${theme.textMain} ${theme.bgCardHover} transition-all active:scale-95`} title="Export to PDF">
                          <FileTextIcon className="w-4 h-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
                {isTyping && (
                  <div className="flex w-full justify-start animate-in fade-in duration-300">
                    <div className={`w-8 h-8 rounded-full ${isDarkMode ? 'bg-white text-black' : 'bg-gray-900 text-white'} flex items-center justify-center shrink-0 mr-4 mt-1 shadow-md`}><Landmark className="w-4 h-4" strokeWidth={1.75} /></div>
                    <div className="flex items-center gap-1.5 pt-3">
                      <div className={`w-2 h-2 ${isDarkMode ? 'bg-gray-500' : 'bg-gray-400'} rounded-full animate-pulse`}></div>
                      <div className={`w-2 h-2 ${isDarkMode ? 'bg-gray-500' : 'bg-gray-400'} rounded-full animate-pulse delay-150`}></div>
                      <div className={`w-2 h-2 ${isDarkMode ? 'bg-gray-500' : 'bg-gray-400'} rounded-full animate-pulse delay-300`}></div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} className="h-4" />
              </div>
            )}
          </div>

          <div className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t ${isDarkMode ? 'from-black via-black/90' : 'from-white via-white/90'} to-transparent pt-12 pb-6 px-4 transition-colors duration-300`}>
            <div className="max-w-3xl mx-auto flex flex-col gap-2">
              {uploadedFiles.length > 0 && (
                <div className="flex gap-2 pb-2 overflow-x-auto px-2">
                  {uploadedFiles.map((f, idx) => (
                    <div key={idx} className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${isDarkMode ? 'bg-[#2c2c2e] text-white' : 'bg-gray-200 text-black'} text-sm shrink-0 border ${theme.borderInput}`}>
                      <FileTextIcon className="w-4 h-4" strokeWidth={1.75} />
                      <span className="max-w-[150px] truncate">{f.name}</span>
                      <button onClick={() => setUploadedFiles(files => files.filter((_, i) => i !== idx))} className="hover:text-red-400 focus:outline-none">❌</button>
                    </div>
                  ))}
                </div>
              )}
              <div className={`relative flex items-end ${theme.bgInput} backdrop-blur-2xl rounded-[2rem] p-2 border ${theme.borderInput} ${theme.shadow} focus-within:border-blue-500/50 transition-all duration-300`}>

                <label className={`p-3 ${theme.iconColor} hover:${theme.textMain} transition-colors shrink-0 rounded-full cursor-pointer ${isDarkMode ? 'hover:bg-white/5' : 'hover:bg-black/5'} active:scale-95`}>
                  {isUploading ? <Loader2 className="w-5 h-5 lucide-spin" strokeWidth={1.75} /> : <Paperclip className="w-5 h-5" strokeWidth={1.75} />}
                  <input type="file" className="hidden" accept=".pdf,image/*" onChange={handleFileUpload} disabled={isUploading || isTyping} />
                </label>

                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Message GeM AI..."
                  className={`w-full max-h-48 bg-transparent ${theme.textMain} placeholder:text-gray-500 resize-none outline-none py-3.5 px-2 overflow-y-auto text-[15px]`}
                  rows={1}
                />

                <div className="flex items-center p-2 shrink-0">
                  {input.trim() ? (
                    <button onClick={() => handleSend(null)} className={`p-2 ${isDarkMode ? 'bg-white text-black hover:bg-gray-200' : 'bg-black text-white hover:bg-gray-800'} rounded-full transition-colors shadow-lg animate-in zoom-in duration-200 active:scale-95`}>
                      <ArrowUp className="w-5 h-5" strokeWidth={2} />
                    </button>
                  ) : (
                    <button onClick={toggleListen} className={`p-2 ${isListening ? 'text-red-500 animate-pulse bg-red-500/10' : `${theme.iconColor} hover:${theme.textMain} ${isDarkMode ? 'hover:bg-white/5' : 'hover:bg-black/5'}`} transition-all rounded-full active:scale-95`}>
                      <Mic className="w-5 h-5" strokeWidth={1.75} />
                    </button>
                  )}
                </div>
              </div>
              <div className={`text-center text-xs ${theme.textMuted} mt-4 tracking-wide`}>GeM AI uses local AI execution. Verify results.</div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
