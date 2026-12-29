import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { chatAPI } from '../services/api';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import {
  Plus, MessageSquare, Send, Copy, RotateCcw, Trash2, Edit3, Compass, Check, X,
} from 'lucide-react';

export const ChatPage = () => {
  const { profile } = useAuth();
  const { addToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [typing, setTyping] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');

  const messagesEndRef = useRef(null);

  const suggestedPrompts = [
    'Which careers align best with my current Career DNA and evidence?',
    `What are my top skill gaps for ${profile?.careerGoal || 'AI Engineer'} and what should I learn first?`,
    'Summarize my active roadmap progress and recommend my next milestone.',
    'Review my latest resume scan and job compatibility gaps.',
    'Which project should I build next to strengthen my portfolio?',
    'What should I prioritize in mock interviews this week?',
  ];

  const fetchHistory = useCallback(async () => {
    try {
      const { data } = await chatAPI.getConversations();
      setConversations(data || []);
    } catch (err) {
      console.error('Error fetching chat history:', err);
    }
  }, []);

  const loadConversation = useCallback(async (id) => {
    setLoading(true);
    try {
      const { data } = await chatAPI.getConversation(id);
      setActiveChat(data);
      setMessages(data.messages || []);
    } catch (err) {
      addToast(err.response?.data?.message || 'Error loading conversation.', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  useEffect(() => {
    const chatId = searchParams.get('id');
    if (chatId) {
      loadConversation(chatId);
    } else {
      setActiveChat(null);
      setMessages([]);
    }
  }, [searchParams, loadConversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const handleSendMessage = async (textToSend) => {
    const text = (textToSend ?? inputValue).trim();
    if (!text || typing) return;

    setInputValue('');
    const tempId = `temp-${Date.now()}`;
    const userMsg = { role: 'user', content: text, _id: tempId };
    setMessages((prev) => [...prev, userMsg]);
    setTyping(true);

    try {
      const { data } = await chatAPI.sendMessage(text, activeChat?._id);
      setMessages(data.conversation.messages);
      setActiveChat(data.conversation);
      if (!activeChat) {
        setSearchParams({ id: data.conversation._id });
      }
      fetchHistory();
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m._id !== tempId));
      addToast(err.response?.data?.message || 'AI Mentor request failed. Please try again.', 'error');
    } finally {
      setTyping(false);
    }
  };

  const handleRegenerate = async () => {
    if (!activeChat?._id || typing) return;
    setTyping(true);
    try {
      const { data } = await chatAPI.regenerate(activeChat._id);
      setMessages(data.conversation.messages);
      setActiveChat(data.conversation);
      addToast('Response regenerated.');
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not regenerate response.', 'error');
    } finally {
      setTyping(false);
    }
  };

  const handleNewChat = () => {
    setSearchParams({});
    setActiveChat(null);
    setMessages([]);
  };

  const handleRenameSubmit = async (id, e) => {
    e.stopPropagation();
    if (!editingTitle.trim()) return;
    try {
      const { data } = await chatAPI.renameConversation(id, editingTitle.trim());
      setConversations((prev) => prev.map((c) => (c._id === id ? { ...c, title: data.title } : c)));
      if (activeChat?._id === id) setActiveChat((prev) => ({ ...prev, title: data.title }));
      setEditingId(null);
      addToast('Conversation renamed.');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to rename conversation.', 'error');
    }
  };

  const handleDeleteChat = async (id, e) => {
    e.stopPropagation();
    try {
      await chatAPI.deleteConversation(id);
      addToast('Conversation removed');
      if (activeChat?._id === id) handleNewChat();
      fetchHistory();
    } catch (err) {
      addToast(err.response?.data?.message || 'Error deleting conversation.', 'error');
    }
  };

  const handleCopyText = (text) => {
    navigator.clipboard.writeText(text);
    addToast('Response copied to clipboard!');
  };

  return (
    <div className="min-h-[calc(100vh-140px)] lg:h-[calc(100vh-140px)] flex flex-col md:flex-row gap-6">
      {/* Sidebar - Chat History */}
      <Card className="w-full md:w-72 flex flex-col p-4 md:h-full shrink-0">
        <Button
          variant="primary"
          onClick={handleNewChat}
          className="w-full flex items-center justify-center gap-2 mb-4 text-xs"
        >
          <Plus className="w-4 h-4" />
          <span>New Mentor Session</span>
        </Button>

        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 max-h-56 md:max-h-none">
          <div className="text-[11px] uppercase font-semibold text-gray-400 dark:text-zinc-500 tracking-wider mb-2">History</div>
          {conversations.length === 0 ? (
            <div className="text-xs text-gray-400 text-center py-4">No conversations yet.</div>
          ) : (
            conversations.map((chat) => (
              <div
                key={chat._id}
                onClick={() => setSearchParams({ id: chat._id })}
                className={`group flex items-center justify-between p-2.5 rounded-xl text-xs font-medium cursor-pointer transition-all ${
                  activeChat?._id === chat._id
                    ? 'bg-[#E8E8FD] text-gray-900 dark:bg-zinc-800/80 dark:text-zinc-100'
                    : 'text-gray-600 hover:bg-gray-50 dark:text-zinc-400 dark:hover:bg-zinc-900/60'
                }`}
              >
                {editingId === chat._id ? (
                  <div className="flex items-center gap-1 w-full" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      className="flex-1 px-2 py-1 text-xs rounded bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700"
                    />
                    <button type="button" aria-label="Save title" onClick={(e) => handleRenameSubmit(chat._id, e)} className="text-emerald-600 p-1">
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" aria-label="Cancel rename" onClick={() => setEditingId(null)} className="text-gray-400 p-1">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 truncate">
                      <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{chat.title}</span>
                    </div>
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        aria-label="Rename conversation"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(chat._id);
                          setEditingTitle(chat.title);
                        }}
                        className="p-1 text-gray-400 hover:text-indigo-500 rounded"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete conversation"
                        onClick={(e) => handleDeleteChat(chat._id, e)}
                        className="p-1 text-gray-400 hover:text-red-500 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Chat Area */}
      <Card className="flex-1 flex flex-col p-0 overflow-hidden min-h-[480px] md:h-full">
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {messages.length === 0 && !loading && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto py-8">
              <div className="w-12 h-12 bg-[#E8E8FD] dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 rounded-2xl flex items-center justify-center mb-4">
                <Compass className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-zinc-100">Context-Aware AI Career Mentor</h2>
              <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1 mb-6">
                Grounded in your Career DNA, verified skill assessments, career match reports, active roadmaps, resume scans, and job compatibility reports.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                {suggestedPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSendMessage(prompt)}
                    className="p-3 border border-gray-100 dark:border-zinc-800 rounded-xl text-xs text-left text-gray-600 dark:text-zinc-400 hover:border-indigo-200 dark:hover:border-zinc-700 hover:bg-[#FAF9F6] dark:hover:bg-zinc-900/60 font-medium transition-all"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading ? (
            <div className="space-y-4">
              <div className="h-10 bg-gray-100 dark:bg-zinc-800/60 rounded-xl animate-pulse w-3/4" />
              <div className="h-16 bg-gray-100 dark:bg-zinc-800/60 rounded-xl animate-pulse w-2/3" />
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isLastModel = msg.role === 'model' && idx === messages.length - 1;
              return (
                <div
                  key={msg._id || idx}
                  className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-2xl p-4 rounded-2xl text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[#E8E8FD] text-gray-900 dark:bg-indigo-950/50 dark:text-zinc-100 rounded-tr-none'
                        : 'bg-gray-50 text-gray-800 dark:bg-zinc-900 dark:text-zinc-300 rounded-tl-none border border-gray-100 dark:border-zinc-800'
                    }`}
                  >
                    <p className="whitespace-pre-wrap text-xs sm:text-sm">{msg.content}</p>

                    {msg.role === 'model' && (
                      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 border-t border-gray-200/50 dark:border-zinc-800 pt-2 text-[11px] text-gray-400">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleCopyText(msg.content)}
                            className="hover:text-gray-600 dark:hover:text-zinc-200 flex items-center gap-1"
                          >
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </button>
                          {isLastModel && activeChat?._id && (
                            <button
                              type="button"
                              onClick={handleRegenerate}
                              className="hover:text-gray-600 dark:hover:text-zinc-200 flex items-center gap-1"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Regenerate</span>
                            </button>
                          )}
                        </div>
                        {msg.meta?.source && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-white dark:bg-zinc-950 border border-gray-100 dark:border-zinc-800">
                            {msg.meta.source === 'gemini' ? `Gemini (${msg.meta.promptVersion || 'v2'})` : 'Offline Context Mentor'}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {typing && (
            <div className="flex gap-4 justify-start">
              <div className="bg-gray-50 dark:bg-zinc-900 border border-gray-100 dark:border-zinc-800 p-4 rounded-2xl rounded-tl-none flex items-center gap-1.5">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="p-4 border-t border-gray-100 dark:border-zinc-800 bg-white/60 dark:bg-zinc-950/60 glass">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex gap-3"
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask about your Career DNA, skill gaps, roadmap, projects, or interviews..."
              className="flex-1 px-4 py-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 dark:focus:ring-zinc-800 text-gray-900 dark:text-zinc-100"
            />
            <Button type="submit" variant="primary" disabled={typing} className="px-4 py-3 flex items-center justify-center shrink-0" aria-label="Send message">
              <Send className="w-4 h-4 text-gray-700 dark:text-zinc-200" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
};
