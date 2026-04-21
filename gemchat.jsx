import React, { useState, useRef, useEffect } from 'react';
import { 
  Plus, 
  ArrowUp, 
  Paperclip, 
  Headphones, 
  PanelLeft, 
  Landmark,
  FileText,
  Briefcase,
  HelpCircle,
  Sparkles,
  ChevronDown,
  Sun,
  Moon,
  Info,
  ShieldCheck,
  TrendingUp,
  Users,
  ArrowLeft
} from 'lucide-react';

export default function App() {
  // App states
  const [isAppOpen, setIsAppOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [showGemInfo, setShowGemInfo] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  // Theme Variables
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

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, showGemInfo]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleSend = async (forcedText = null) => {
    const textToSend = forcedText || input;
    if (!textToSend.trim() && !forcedText) return;
    
    if (showGemInfo) setShowGemInfo(false);

    const newMessages = [...messages, { role: 'user', content: textToSend.trim() }];
    setMessages(newMessages);
    if (!forcedText) setInput('');
    setIsTyping(true);

    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    try {
      const aiPrompt = uploadedFiles.length > 0 
        ? `[Uploaded Context]\n${uploadedFiles.map(f => `File: ${f.name}\nContent:\n${f.text}`).join('\n\n')}\n\nUser Question: ${textToSend.trim()}`
        : textToSend.trim();

      const reqMessages = [...messages, { role: 'user', content: aiPrompt }];
      
      const res = await fetch(`http://localhost:8000/api/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: reqMessages })
      });
      const data = await res.json();
      if(data.status === "success") {
        setMessages([...newMessages, data.message]);
        setUploadedFiles([]); // Clear chips after send
      } else {
        setMessages([...newMessages, {role: "assistant", content: `Error: ${data.message?.content || data.message}`}]);
      }
    } catch(err) {
      setMessages([...newMessages, {role: "assistant", content: "Connection failed."}]);
    }
    setIsTyping(false);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if(!file) return;
    
    setIsUploading(true);
    
    const formData = new FormData();
    formData.append("file", file);
    
    try {
      const res = await fetch(`http://localhost:8000/api/v1/chat/upload`, {
        method: "POST",
        body: formData
      });
      const data = await res.json();
      
      if(data.status === "success") {
        setUploadedFiles(prev => [...prev, { name: file.name, text: data.extracted_text }]);
      } else {
        setMessages(prev => [...prev, {role: "assistant", content: `Failed to extract text from file: ${data.message}`}]);
      }
    } catch(err) {
      setMessages(prev => [...prev, {role: "assistant", content: `Error uploading file.`}]);
    }
    
    setIsUploading(false);
    e.target.value = null;
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const suggestPrompt = (text) => {
    setInput(text);
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  // ==========================================
  // VIEW 1: INITIAL PREMIUM SEARCH BAR
  // ==========================================
  if (!isAppOpen) {
    return (
      <div className={`flex flex-col items-center justify-center h-screen w-full transition-colors duration-500 ${theme.bgMain} ${theme.textMain} relative overflow-hidden font-sans`}>
        {/* Background Ambient Glows */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[80%] w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none"></div>
        {isDarkMode && <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-purple-600/10 rounded-full blur-[100px] pointer-events-none"></div>}

        <div className="z-10 flex flex-col items-center w-full max-w-3xl px-6 animate-in fade-in zoom-in duration-700 ease-out">
          
          <div className="flex flex-col items-center mb-10">
            <div className={`w-20 h-20 rounded-[1.5rem] ${isDarkMode ? 'bg-gradient-to-b from-[#1c1c1e] to-black border-[#2c2c2e]' : 'bg-gradient-to-b from-gray-100 to-white border-gray-200'} border shadow-2xl flex items-center justify-center mb-6`}>
              <Landmark className={isDarkMode ? 'text-gray-100 w-10 h-10' : 'text-gray-900 w-10 h-10'} />
            </div>
            <h1 className={`text-4xl md:text-5xl font-semibold tracking-tight text-transparent bg-clip-text ${isDarkMode ? 'bg-gradient-to-b from-white to-gray-400' : 'bg-gradient-to-b from-gray-900 to-gray-500'} mb-3`}>
              GeM AI
            </h1>
            <p className={`${theme.textMuted} text-lg text-center max-w-md`}>
              Your smart and secure procurement assistant.
            </p>
          </div>

          <div 
            onClick={() => setIsAppOpen(true)}
            className={`w-full h-16 rounded-full ${isDarkMode ? 'bg-[#1c1c1e]/60 hover:bg-[#2c2c2e]/60 hover:border-gray-600/50' : 'bg-white/80 hover:bg-white hover:border-gray-300'} backdrop-blur-2xl border ${theme.borderInput} shadow-[0_10px_40px_rgba(0,0,0,0.1)] flex items-center px-5 cursor-pointer transition-all duration-300 group hover:scale-[1.02]`}
          >
            <Sparkles className={`w-6 h-6 ${theme.textMuted} group-hover:text-blue-500 transition-colors duration-300 mr-4`} />
            <span className={`${theme.textMuted} text-lg font-medium group-hover:${theme.textMain} transition-colors`}>
              Message GeM AI...
            </span>
            <div className={`ml-auto w-8 h-8 rounded-full ${isDarkMode ? 'bg-white/10 group-hover:bg-white group-hover:text-black' : 'bg-gray-100 group-hover:bg-black group-hover:text-white'} flex items-center justify-center transition-all duration-300`}>
               <ArrowUp className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW 2: FULL CHATBOT UI
  // ==========================================
  return (
    <div className={`flex h-screen w-full ${theme.bgMain} ${theme.textMain} font-sans overflow-hidden transition-colors duration-300 selection:bg-blue-500/30`}>
      
      {/* Sidebar Overlay for Mobile */}
      {!isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 md:hidden transition-opacity"
          onClick={() => setIsSidebarOpen(true)}
        />
      )}

      {/* Sidebar Wrapper - Animates Width to 0 to give space to Chat */}
      <div 
        className={`fixed md:relative z-50 h-full flex-shrink-0 transition-all duration-300 ease-in-out
        ${isSidebarOpen ? 'w-[280px] translate-x-0' : 'w-0 -translate-x-full md:translate-x-0'} 
        ${theme.bgSidebar} ${theme.border} border-r overflow-hidden`}
      >
        <div className="w-[280px] h-full flex flex-col">
          {/* Sidebar Header */}
          <div className="flex items-center justify-between p-3 mt-2">
            <button 
              className={`flex items-center ${theme.bgCardHover} p-2.5 rounded-xl transition-colors group`}
              onClick={() => setIsSidebarOpen(false)}
              title="Close sidebar"
            >
              <PanelLeft className={`w-5 h-5 ${theme.iconColor} group-hover:${theme.textMain}`} />
            </button>
            <button 
              className={`flex items-center ${theme.bgCardHover} p-2.5 rounded-xl transition-colors group`}
              onClick={() => { setMessages([]); setShowGemInfo(false); }}
              title="New Chat"
            >
              <Plus className={`w-5 h-5 ${theme.iconColor} group-hover:${theme.textMain}`} />
            </button>
          </div>

          {/* New Feature Button: Know about GeM */}
          <div className="px-3 mt-2">
             <button 
                onClick={() => setShowGemInfo(true)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl ${isDarkMode ? 'bg-blue-600/10 hover:bg-blue-600/20 text-blue-400' : 'bg-blue-50 hover:bg-blue-100 text-blue-600'} transition-all duration-200 border border-transparent ${isDarkMode ? 'hover:border-blue-500/30' : 'hover:border-blue-200'} font-medium`}
              >
                <Info className="w-5 h-5" />
                Know about GeM
              </button>
          </div>

          {/* Chat History */}
          <div className="flex-1 overflow-y-auto px-3 py-2 space-y-6 text-sm scrollbar-thin mt-4">
            <div>
              <h3 className={`text-xs ${theme.textMuted} font-medium px-3 pb-2`}>Today</h3>
              <div className="space-y-0.5">
                <button className={`w-full text-left truncate px-3 py-2.5 rounded-xl ${theme.bgCardHover} transition-colors`}>
                  Registering as MSME on GeM
                </button>
                <button className={`w-full text-left truncate px-3 py-2.5 rounded-xl ${theme.bgCardHover} transition-colors`}>
                  Track order #GEM-2026-AB...
                </button>
              </div>
            </div>
            <div>
              <h3 className={`text-xs ${theme.textMuted} font-medium px-3 pb-2`}>Previous 7 Days</h3>
              <div className="space-y-0.5">
                <button className={`w-full text-left truncate px-3 py-2.5 rounded-xl ${theme.bgCardHover} transition-colors`}>
                  L1 Purchase guidelines
                </button>
                <button className={`w-full text-left truncate px-3 py-2.5 rounded-xl ${theme.bgCardHover} transition-colors`}>
                  Reverse Auction process
                </button>
              </div>
            </div>
          </div>

          {/* Sidebar Footer (User & Theme Toggle) */}
          <div className={`p-4 border-t ${theme.border} ${theme.bgSidebar} flex flex-col gap-2`}>
            <div className="flex items-center justify-between px-1 mb-2">
              <span className={`text-xs font-medium ${theme.textMuted}`}>Theme</span>
              <button 
                onClick={() => setIsDarkMode(!isDarkMode)}
                className={`p-1.5 rounded-lg ${theme.bgCardHover} transition-colors`}
              >
                {isDarkMode ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4 text-blue-600" />}
              </button>
            </div>
            <button className={`flex items-center w-full gap-3 p-2.5 rounded-xl ${theme.bgCardHover} transition-colors`}>
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-indigo-800 flex items-center justify-center text-white font-medium text-sm shadow-sm">
                G
              </div>
              <div className={`flex-1 text-left text-sm font-medium ${theme.textMain} truncate`}>
                GeM User
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Main Area */}
      <div className={`flex-1 flex flex-col h-[calc(100vh-2rem)] relative min-w-0 ${theme.bgMain} transition-colors duration-300`}>
        
        {/* Top Header */}
        <div className={`flex items-center justify-between p-3 absolute top-0 left-0 right-0 z-10 ${isDarkMode ? 'bg-black/50' : 'bg-white/70'} backdrop-blur-xl border-b border-transparent md:${theme.border} transition-colors duration-300`}>
          <div className="flex items-center gap-2">
            {!isSidebarOpen && (
              <button 
                className={`p-2.5 rounded-xl ${theme.bgCardHover} transition-colors`}
                onClick={() => setIsSidebarOpen(true)}
              >
                <PanelLeft className={`w-5 h-5 ${theme.iconColor}`} />
              </button>
            )}
              <button className={`flex items-center gap-2 text-lg font-medium ${theme.textMain} ${theme.bgCardHover} px-4 py-2 rounded-xl transition-colors group`}>
                GeM AI 
              </button>
          </div>
        </div>

        {/* Content Area (Chat OR Info Page) */}
        <div className="flex-1 overflow-y-auto pt-20 pb-40 px-4 md:px-0">
          
          {showGemInfo ? (
            // ==========================================
            // "KNOW ABOUT GEM" PRESENTATION SLIDE
            // ==========================================
            <div className="max-w-4xl mx-auto px-4 py-8 animate-in slide-in-from-bottom-8 fade-in duration-500">
              <button 
                onClick={() => setShowGemInfo(false)}
                className={`flex items-center gap-2 mb-8 ${theme.textMuted} hover:${theme.textMain} transition-colors font-medium`}
              >
                <ArrowLeft className="w-5 h-5" /> Back to Chat
              </button>

              <div className="flex flex-col items-center text-center mb-16">
                <div className={`w-24 h-24 rounded-[2rem] ${isDarkMode ? 'bg-gradient-to-br from-gray-800 to-black border-gray-700' : 'bg-gradient-to-br from-blue-50 to-white border-blue-100'} border shadow-2xl flex items-center justify-center mb-8`}>
                  <Landmark className={`w-12 h-12 ${isDarkMode ? 'text-white' : 'text-blue-600'}`} />
                </div>
                <h1 className={`text-4xl md:text-5xl font-bold mb-4 tracking-tight`}>
                  Government e-Marketplace
                </h1>
                <p className={`text-lg md:text-xl ${theme.textMuted} max-w-2xl leading-relaxed`}>
                  The National Public Procurement Portal. A one-stop platform facilitating online procurement of common use Goods & Services required by various Government Departments.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                <div className={`p-8 rounded-3xl ${theme.bgCard} border ${theme.borderInput} shadow-sm hover:shadow-md transition-shadow`}>
                  <ShieldCheck className="w-10 h-10 text-green-500 mb-5" />
                  <h3 className="text-xl font-semibold mb-3">Transparent</h3>
                  <p className={`${theme.textMuted} leading-relaxed`}>
                    Eliminates human interface in vendor registration, order placement, and payment processing, ensuring absolute clarity.
                  </p>
                </div>
                <div className={`p-8 rounded-3xl ${theme.bgCard} border ${theme.borderInput} shadow-sm hover:shadow-md transition-shadow`}>
                  <TrendingUp className="w-10 h-10 text-blue-500 mb-5" />
                  <h3 className="text-xl font-semibold mb-3">Efficient</h3>
                  <p className={`${theme.textMuted} leading-relaxed`}>
                    Direct purchase, e-bidding, and reverse auction mechanisms significantly reduce procurement cycles and costs.
                  </p>
                </div>
                <div className={`p-8 rounded-3xl ${theme.bgCard} border ${theme.borderInput} shadow-sm hover:shadow-md transition-shadow`}>
                  <Users className="w-10 h-10 text-purple-500 mb-5" />
                  <h3 className="text-xl font-semibold mb-3">Inclusive</h3>
                  <p className={`${theme.textMuted} leading-relaxed`}>
                    Provides MSMEs, Startups, and local artisans direct access to the massive government procurement market.
                  </p>
                </div>
              </div>
            </div>

          ) : messages.length === 0 ? (
            
            // ==========================================
            // EMPTY CHAT STATE (Prompt Suggestions)
            // ==========================================
            <div className="flex flex-col items-center justify-center h-full max-w-3xl mx-auto animate-in fade-in duration-500">
              <div className={`w-16 h-16 rounded-[1.2rem] ${isDarkMode ? 'bg-gradient-to-b from-[#1c1c1e] to-black border-[#2c2c2e]' : 'bg-white border-gray-200'} border shadow-xl flex items-center justify-center mb-6`}>
                <Landmark className={`w-8 h-8 ${isDarkMode ? 'text-gray-200' : 'text-gray-800'}`} />
              </div>
              <h1 className={`text-3xl font-medium mb-10 text-center tracking-tight ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
                How can I help you today?
              </h1>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl px-4">
                <button 
                  onClick={() => suggestPrompt("How do I register as a seller on GeM?")}
                  className={`flex flex-col text-left p-5 rounded-2xl border ${theme.borderInput} ${theme.bgCard} ${theme.bgCardHover} transition-all duration-300 group shadow-sm`}
                >
                  <div className={`flex items-center gap-2 text-sm font-medium ${theme.textMain} mb-2`}>
                    <Briefcase className="w-5 h-5 text-blue-500 group-hover:scale-110 transition-transform" /> Seller Registration
                  </div>
                  <div className={`text-sm ${theme.textMuted} leading-relaxed`}>Step-by-step guide to onboarding on the portal.</div>
                </button>
                <button 
                  onClick={() => suggestPrompt("What are the guidelines for direct purchase by a buyer?")}
                  className={`flex flex-col text-left p-5 rounded-2xl border ${theme.borderInput} ${theme.bgCard} ${theme.bgCardHover} transition-all duration-300 group shadow-sm`}
                >
                  <div className={`flex items-center gap-2 text-sm font-medium ${theme.textMain} mb-2`}>
                    <Landmark className="w-5 h-5 text-green-500 group-hover:scale-110 transition-transform" /> Buyer Guidelines
                  </div>
                  <div className={`text-sm ${theme.textMuted} leading-relaxed`}>Rules for L1 and direct government procurement.</div>
                </button>
                <button 
                  onClick={() => suggestPrompt("Explain the Reverse Auction process")}
                  className={`flex flex-col text-left p-5 rounded-2xl border ${theme.borderInput} ${theme.bgCard} ${theme.bgCardHover} transition-all duration-300 group shadow-sm`}
                >
                  <div className={`flex items-center gap-2 text-sm font-medium ${theme.textMain} mb-2`}>
                    <FileText className="w-5 h-5 text-purple-500 group-hover:scale-110 transition-transform" /> Bids & Tenders
                  </div>
                  <div className={`text-sm ${theme.textMuted} leading-relaxed`}>Understand the dynamic bidding ecosystem.</div>
                </button>
                <button 
                  onClick={() => suggestPrompt("Track my order status and payments")}
                  className={`flex flex-col text-left p-5 rounded-2xl border ${theme.borderInput} ${theme.bgCard} ${theme.bgCardHover} transition-all duration-300 group shadow-sm`}
                >
                  <div className={`flex items-center gap-2 text-sm font-medium ${theme.textMain} mb-2`}>
                    <HelpCircle className="w-5 h-5 text-orange-500 group-hover:scale-110 transition-transform" /> Order Support
                  </div>
                  <div className={`text-sm ${theme.textMuted} leading-relaxed`}>Help with dispatches, invoicing and CRAC.</div>
                </button>
              </div>
            </div>
          ) : (
            
            // ==========================================
            // ACTIVE CHAT LIST
            // ==========================================
            <div className="flex flex-col w-full max-w-3xl mx-auto space-y-6">
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  
                  {msg.role === 'assistant' && (
                    <div className={`w-8 h-8 rounded-full ${isDarkMode ? 'bg-white text-black' : 'bg-gray-900 text-white'} flex items-center justify-center shrink-0 mr-4 mt-1 shadow-md`}>
                       <Landmark className="w-4 h-4" />
                    </div>
                  )}
                  
                  <div 
                    className={`max-w-[85%] md:max-w-[75%] px-5 py-3.5 text-[15.5px] leading-relaxed shadow-sm ${
                      msg.role === 'user' 
                        ? `${theme.bgUserBubble} ${theme.textUserBubble} rounded-3xl rounded-tr-sm` 
                        : `${theme.textMain} rounded-3xl ${isDarkMode ? '' : 'bg-gray-100/50 border border-gray-100'}`
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ))}
              
              {isTyping && (
                <div className="flex w-full justify-start animate-in fade-in duration-300">
                  <div className={`w-8 h-8 rounded-full ${isDarkMode ? 'bg-white text-black' : 'bg-gray-900 text-white'} flex items-center justify-center shrink-0 mr-4 mt-1 shadow-md`}>
                     <Landmark className="w-4 h-4" />
                  </div>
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

        {/* Input Area (Floating Apple Style Pill) */}
        <div className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t ${isDarkMode ? 'from-black via-black/90' : 'from-white via-white/90'} to-transparent pt-12 pb-6 px-4 transition-colors duration-300`}>
          <div className="max-w-3xl mx-auto flex flex-col gap-2">
            {uploadedFiles.length > 0 && (
              <div className="flex gap-2 pb-2 overflow-x-auto px-2">
                {uploadedFiles.map((f, idx) => (
                  <div key={idx} className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${isDarkMode ? 'bg-[#2c2c2e] text-white' : 'bg-gray-200 text-black'} text-sm shrink-0 border ${theme.borderInput}`}>
                    <FileText className="w-4 h-4" />
                    <span className="max-w-[150px] truncate">{f.name}</span>
                    <button onClick={() => setUploadedFiles(files => files.filter((_, i) => i !== idx))} className="hover:text-red-400 focus:outline-none">❌</button>
                  </div>
                ))}
              </div>
            )}
            <div className={`relative flex items-end ${theme.bgInput} backdrop-blur-2xl rounded-[2rem] p-2 border ${theme.borderInput} ${theme.shadow} focus-within:border-blue-500/50 transition-all duration-300`}>
              
              <label className={`p-3 ${theme.iconColor} hover:${theme.textMain} transition-colors shrink-0 rounded-full cursor-pointer ${isDarkMode ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}>
                <Paperclip className="w-5 h-5" />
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
                  <button 
                    onClick={handleSend}
                    className={`p-2 ${isDarkMode ? 'bg-white text-black hover:bg-gray-200' : 'bg-black text-white hover:bg-gray-800'} rounded-full transition-colors shadow-lg animate-in zoom-in duration-200`}
                  >
                    <ArrowUp className="w-5 h-5" />
                  </button>
                ) : (
                  <button className={`p-2 ${theme.iconColor} hover:${theme.textMain} transition-colors rounded-full ${isDarkMode ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}>
                    <Headphones className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
            
            <div className={`text-center text-xs ${theme.textMuted} mt-4 tracking-wide`}>
              GeM AI can make mistakes. Consider verifying important information on the official portal.
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}