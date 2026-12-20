
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { parseChatHtml, getSummarizedHistory } from './utils/chatParser';
import { analyzeHistory, chatWithHistory } from './services/geminiService';
import { Conversation, ChatMessage } from './types';

const App: React.FC = () => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [userQuery, setUserQuery] = useState('');
  const [chatLog, setChatLog] = useState<ChatMessage[]>([]);
  const [isChatting, setIsChatting] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatLog]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.html')) {
      setError("Please upload a valid 'chat.html' file from your ChatGPT export.");
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    setAnalysis(null);

    try {
      const text = await file.text();
      const parsed = parseChatHtml(text);
      
      if (parsed.length === 0) {
        throw new Error("Could not find any conversations in the uploaded file. Ensure it is the standard chat.html export.");
      }

      setConversations(parsed);
      const summary = getSummarizedHistory(parsed, 40); // Send more snippets for better context
      const initialAnalysis = await analyzeHistory(summary);
      setAnalysis(initialAnalysis || "No analysis generated.");
    } catch (err: any) {
      setError(err.message || "An error occurred while parsing the file.");
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userQuery.trim() || isChatting || conversations.length === 0) return;

    const query = userQuery;
    setUserQuery('');
    
    const newUserMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: query,
      timestamp: new Date()
    };
    
    setChatLog(prev => [...prev, newUserMsg]);
    setIsChatting(true);

    try {
      const context = getSummarizedHistory(conversations, 50);
      const historyForGemini = chatLog.map(c => ({
          role: c.role === 'ai' ? 'ai' : 'user',
          content: c.text
      }));
      
      const response = await chatWithHistory(context, query, historyForGemini);
      
      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        text: response || "I couldn't generate a response.",
        timestamp: new Date()
      };
      
      setChatLog(prev => [...prev, aiMsg]);
    } catch (err) {
      setError("Failed to get response from AI agent.");
    } finally {
      setIsChatting(false);
    }
  };

  const reset = () => {
    setConversations([]);
    setAnalysis(null);
    setChatLog([]);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Header */}
      <header className="bg-indigo-700 text-white p-4 shadow-lg sticky top-0 z-10">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-white p-2 rounded-lg text-indigo-700">
               <i className="fas fa-history text-xl"></i>
            </div>
            <h1 className="text-xl font-bold tracking-tight">ChatGPT History Analyst</h1>
          </div>
          {conversations.length > 0 && (
            <button 
              onClick={reset}
              className="text-sm bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 rounded transition-colors border border-indigo-400"
            >
              Start New Analysis
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 md:p-6">
        {conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="bg-white p-10 rounded-2xl shadow-xl border border-slate-200 max-w-xl w-full">
              <div className="mb-6 inline-flex p-4 bg-indigo-50 text-indigo-600 rounded-full">
                <i className="fas fa-file-upload text-4xl"></i>
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Analyze Your Chat History</h2>
              <p className="text-slate-600 mb-8">
                Upload your <code className="bg-slate-100 px-1 rounded">chat.html</code> file from the ChatGPT Data Export to get deep insights into your past interactions, projects, and queries.
              </p>
              
              <label className="block">
                <span className="sr-only">Choose chat.html file</span>
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept=".html"
                  className="block w-full text-sm text-slate-500
                    file:mr-4 file:py-3 file:px-6
                    file:rounded-full file:border-0
                    file:text-sm file:font-semibold
                    file:bg-indigo-600 file:text-white
                    hover:file:bg-indigo-700 cursor-pointer
                    transition-all duration-200"
                />
              </label>

              <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-slate-500">
                <div className="flex flex-col items-center gap-2">
                  <i className="fas fa-shield-alt text-indigo-400"></i>
                  <span>Private Processing</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <i className="fas fa-chart-line text-indigo-400"></i>
                  <span>Pattern Discovery</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <i className="fas fa-search text-indigo-400"></i>
                  <span>Project Recall</span>
                </div>
              </div>
            </div>

            {isAnalyzing && (
              <div className="mt-8 flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                <p className="text-indigo-700 font-medium animate-pulse">Deep scanning your history with Gemini AI...</p>
              </div>
            )}

            {error && (
              <div className="mt-8 p-4 bg-red-50 text-red-700 rounded-lg border border-red-100 max-w-md">
                <i className="fas fa-exclamation-circle mr-2"></i> {error}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-start">
            
            {/* Sidebar Stats & Info */}
            <div className="lg:col-span-4 space-y-6 sticky top-24">
              <div className="bg-white p-6 rounded-xl shadow-md border border-slate-200">
                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <i className="fas fa-chart-pie text-indigo-500"></i>
                  Quick Stats
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Conversations</p>
                    <p className="text-2xl font-black text-indigo-600">{conversations.length}</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg">
                    <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Messages (est)</p>
                    <p className="text-2xl font-black text-indigo-600">
                      {conversations.reduce((acc, curr) => acc + curr.messages.length, 0)}
                    </p>
                  </div>
                </div>
              </div>

              {analysis && (
                <div className="bg-indigo-50 p-6 rounded-xl shadow-md border border-indigo-100">
                  <h3 className="text-lg font-bold text-indigo-900 mb-3 flex items-center gap-2">
                    <i className="fas fa-robot text-indigo-600"></i>
                    Initial Insights
                  </h3>
                  <div className="text-indigo-800 text-sm leading-relaxed prose prose-indigo">
                    {analysis.split('\n').map((line, i) => (
                      <p key={i} className="mb-2">{line}</p>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Chat Interface */}
            <div className="lg:col-span-8 flex flex-col bg-white rounded-xl shadow-xl border border-slate-200 h-[80vh] overflow-hidden">
              <div className="p-4 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  <h3 className="font-bold text-slate-700">Chat History Assistant</h3>
                </div>
                <span className="text-xs text-slate-500">Powered by Gemini 3 Pro</span>
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
                {chatLog.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 italic text-center p-10">
                    <i className="fas fa-comments text-4xl mb-4 opacity-20"></i>
                    <p>Ask anything about your past conversations.<br/>Try: "Summarize my coding projects" or "What was I asking about travel in June?"</p>
                  </div>
                )}
                {chatLog.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] p-4 rounded-2xl shadow-sm ${
                      msg.role === 'user' 
                        ? 'bg-indigo-600 text-white rounded-tr-none' 
                        : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none'
                    }`}>
                      <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                      <span className={`text-[10px] mt-2 block opacity-50 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))}
                {isChatting && (
                  <div className="flex justify-start">
                    <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-slate-100 shadow-sm flex items-center gap-2">
                      <span className="w-2 h-2 bg-indigo-300 rounded-full animate-bounce"></span>
                      <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                      <span className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Input Area */}
              <form onSubmit={handleAskQuestion} className="p-4 bg-white border-t border-slate-200">
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={userQuery}
                    onChange={(e) => setUserQuery(e.target.value)}
                    placeholder="Ask about your history..."
                    disabled={isChatting}
                    className="w-full bg-slate-100 border-none rounded-full py-3 pl-5 pr-12 focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!userQuery.trim() || isChatting}
                    className="absolute right-2 p-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
                  >
                    <i className={`fas ${isChatting ? 'fa-spinner fa-spin' : 'fa-paper-plane'}`}></i>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

      <footer className="p-4 text-center text-slate-400 text-xs bg-white border-t border-slate-100">
        <p>© 2024 Chat History Analyst Agent • Locally parsed, AI-Powered</p>
      </footer>
    </div>
  );
};

export default App;
