"use client";

import { useState, useRef, useEffect } from "react";
import { useQuery, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { MessageCircle, Send, X, Loader2, Bot, User } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function FinanceAIChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const currentUser = useQuery(api.users.getCurrentUser);
  const chatHistory = useQuery(
    api.aiChat.getChatHistory,
    currentUser?._id ? { userId: currentUser._id } : "skip"
  );
  const askBot = useAction(api.aiChat.askFinanceBot);

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatHistory, loading]);

  const handleSend = async () => {
    if (!message.trim() || loading || !currentUser) return;

    const userMessage = message.trim();
    setMessage("");
    setLoading(true);

    try {
      await askBot({ question: userMessage });
    } catch (error) {
      console.error("Chat error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const suggestions = [
    
  ];

  const userInitial =
    currentUser?.name?.[0]?.toUpperCase() ||
    currentUser?.email?.[0]?.toUpperCase() ||
    "U";

  return (
    <>
      {/* Floating launcher button */}
      <motion.div
        className="fixed bottom-6 right-6 z-50"
        initial={{ opacity: 0, scale: 0.9, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 230, damping: 18 }}
      >
        {!isOpen && (
          <Button
            onClick={() => setIsOpen(true)}
            size="icon"
            className="h-14 w-14 rounded-full shadow-[0_14px_35px_rgba(15,23,42,0.35)] bg-gradient-to-br from-cyan-500 to-green-600 hover:brightness-110 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-500"
          >
            <MessageCircle className="h-6 w-6 text-white" />
          </Button>
        )}
      </motion.div>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-6 right-6 z-50 w-[380px] max-w-[calc(100vw-3rem)]"
          >
            {/* Outer card transparent to avoid white corners on gradient */}
            <Card className="p-0 border-none bg-transparent shadow-none">
              {/* Actual rounded container */}
              <div className="rounded-[1.75rem] overflow-hidden border border-slate-200 bg-white shadow-[0_18px_45px_rgba(15,23,42,0.18)]">
                {/* Header – full gradient */}
                <div className="bg-gradient-to-r from-cyan-500 to-green-500 text-white pb-4 px-5 pt-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="p-[7px] rounded-2xl bg-white/20 backdrop-blur-sm">
                        <Bot className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold leading-tight">
                          Expensio AI
                        </p>
                        <p className="text-[11px] text-white/80 mt-0.5">
                          Aapke finance ka smart dost 💰
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {currentUser && (
                        <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center text-[11px] font-semibold shadow-sm">
                          {userInitial}
                        </div>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsOpen(false)}
                        className="text-white hover:bg-white/20 rounded-full"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Header chips (subtle) */}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <span className="text-[10px] px-2 py-1 rounded-full bg-white/18 backdrop-blur-sm">
                      Ask in Hinglish ya English 😄
                    </span>
                  </div>
                </div>

                {/* Messages */}
                <CardContent className="p-0 flex flex-col h-[430px]">
                  <div className="flex-1 p-4 space-y-4 overflow-y-auto bg-slate-50">
                    {!chatHistory || chatHistory.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
                        <div className="h-12 w-12 rounded-3xl bg-white shadow-sm flex items-center justify-center border border-slate-200">
                          <Bot className="h-6 w-6 text-blue-500" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-900">
                            Namaste! 👋
                          </p>
                          <p className="text-xs text-slate-500 mt-1">
                            Main aapki spending, balance aur summary samajhne
                            mein help karunga.
                          </p>
                        </div>
                        <div className="w-full space-y-2">
                          <p className="text-[11px] text-slate-500 font-semibold text-left">
                            Popular questions
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {suggestions.map((suggestion, i) => (
                              <button
                                key={i}
                                type="button"
                                onClick={() => setMessage(suggestion)}
                                className="text-[11px] px-3 py-1.5 rounded-full bg-white text-slate-700 border border-slate-200 hover:border-blue-400 hover:text-blue-700 hover:bg-blue-50 transition-colors"
                              >
                                {suggestion}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <>
                        {chatHistory.map((msg, i) => (
                          <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.15 }}
                            className={`flex gap-2 ${
                              msg.role === "user"
                                ? "justify-end"
                                : "justify-start"
                            }`}
                          >
                            {msg.role === "assistant" && (
                              <div className="flex-shrink-0 h-8 w-8 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center">
                                <Bot className="h-4 w-4 text-blue-500" />
                              </div>
                            )}

                            <div
                              className={`max-w-[78%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap leading-relaxed shadow-sm ${
                                msg.role === "user"
                                  ? "bg-gradient-to-br from-emerald-500 to-teal-500 text-white rounded-br-sm"
                                  : "bg-white text-slate-900 border border-slate-200 rounded-bl-sm"
                              }`}
                            >
                              {msg.message}
                            </div>

                            {msg.role === "user" && (
                              <div className="flex-shrink-0 h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center">
                                <User className="h-4 w-4 text-slate-700" />
                              </div>
                            )}
                          </motion.div>
                        ))}

                        {loading && (
                          <div className="flex gap-2 justify-start">
                            <div className="flex-shrink-0 h-8 w-8 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center">
                              <Bot className="h-4 w-4 text-blue-500" />
                            </div>
                            <div className="bg-white border border-slate-200 px-3 py-2 rounded-2xl rounded-bl-sm shadow-sm flex items-center gap-2">
                              <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                              <span className="text-xs text-slate-600">
                                Soch raha hoon...lawde ruk 2min 
                              </span>
                            </div>
                          </div>
                        )}

                        <div ref={messagesEndRef} />
                      </>
                    )}
                  </div>

                  {/* Input Area */}
                  <div className="p-3 border-t border-slate-200 bg-white">
                    {/* Quick suggestion chips (small) */}
                    <div className="flex gap-2 mb-2 overflow-x-auto no-scrollbar">
                      {suggestions.slice(0, 3).map((s, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setMessage(s)}
                          className="text-[10px] px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 hover:border-blue-400 hover:text-blue-700 hover:bg-blue-50 whitespace-nowrap transition-colors"
                        >
                          {s}
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-2 items-center">
                      <Input
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Type your question about expenses..."
                        disabled={loading}
                        className="flex-1 text-sm rounded-2xl border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus-visible:ring-emerald-500 focus-visible:border-emerald-500"
                      />
                      <Button
                        onClick={handleSend}
                        disabled={loading || !message.trim()}
                        size="icon"
                        className="rounded-2xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 shadow-sm"
                      >
                        {loading ? (
                          <Loader2 className="h-4 w-4 animate-spin text-white" />
                        ) : (
                          <Send className="h-4 w-4 text-white" />
                        )}
                      </Button>
                    </div>
                    <p className="mt-1 text-[10px] text-slate-400 text-right">
                      Press <span className="font-semibold">Enter</span> to send
                    </p>
                  </div>
                </CardContent>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
