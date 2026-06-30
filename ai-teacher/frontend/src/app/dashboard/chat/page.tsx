"use client";
import { useState, useEffect, useRef } from "react";
import { MessageSquare, Send, Plus, Trash2, Bot, User, FileText } from "lucide-react";
import { useChats, useChat, useCreateChat, useSendMessage } from "@/hooks/useData";
import { useDocuments } from "@/hooks/useData";
import { Button, Spinner, EmptyState, Modal, Select } from "@/components/ui";
import { Chat, ChatMessage, Document } from "@/types";
import { chatsAPI } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import toast from "react-hot-toast";
import { clsx } from "clsx";

export default function ChatPage() {
  const { data: chats = [], isLoading } = useChats();
  const { data: docs = [] } = useDocuments();
  const createChat = useCreateChat();
  const qc = useQueryClient();

  const [activeChatId, setActiveChatId] = useState<number | null>(null);
  const [showNewChat, setShowNewChat] = useState(false);
  const [newChatDoc, setNewChatDoc] = useState("");
  const [newChatTitle, setNewChatTitle] = useState("");

  const readyDocs = (docs as Document[]).filter((d) => d.status === "ready");

  // Auto-select first chat
  useEffect(() => {
    if (chats.length > 0 && !activeChatId) {
      setActiveChatId((chats[0] as Chat).id);
    }
  }, [chats]);

  const handleCreateChat = async () => {
    const doc = readyDocs.find((d) => String(d.id) === newChatDoc);
    const chat = await createChat.mutateAsync({
      document_id: newChatDoc ? Number(newChatDoc) : undefined,
      title: newChatTitle || (doc ? doc.title : "New Chat"),
    });
    setActiveChatId(chat.id);
    setShowNewChat(false);
    setNewChatDoc("");
    setNewChatTitle("");
  };

  const handleDeleteChat = async (id: number) => {
    await chatsAPI.delete(id);
    qc.invalidateQueries({ queryKey: ["chats"] });
    if (activeChatId === id) setActiveChatId(chats.find((c: any) => c.id !== id)?.id ?? null);
    toast.success("Chat deleted.");
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4 animate-fade-in">
      {/* Sidebar — chat list */}
      <div className="w-64 flex-shrink-0 flex flex-col bg-white dark:bg-surface-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="p-3 border-b border-slate-200 dark:border-slate-700">
          <Button className="w-full" size="sm" icon={<Plus size={14} />} onClick={() => setShowNewChat(true)}>
            New Chat
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {isLoading ? <div className="flex justify-center pt-8"><Spinner /></div> :
            chats.length === 0 ? (
              <p className="text-xs text-center text-slate-400 pt-8">No chats yet</p>
            ) : (
              (chats as Chat[]).map((chat) => (
                <div key={chat.id} className={clsx(
                  "group flex items-center gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-colors",
                  activeChatId === chat.id
                    ? "bg-primary-50 dark:bg-primary-950"
                    : "hover:bg-slate-50 dark:hover:bg-surface-700"
                )} onClick={() => setActiveChatId(chat.id)}>
                  <MessageSquare size={14} className={activeChatId === chat.id ? "text-primary-600" : "text-slate-400"} />
                  <div className="flex-1 min-w-0">
                    <p className={clsx("text-xs font-medium truncate", activeChatId === chat.id ? "text-primary-700 dark:text-primary-300" : "text-slate-700 dark:text-slate-300")}>
                      {chat.title}
                    </p>
                  </div>
                  <button onClick={(e) => { e.stopPropagation(); handleDeleteChat(chat.id); }}
                    className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-all p-0.5">
                    <Trash2 size={12} />
                  </button>
                </div>
              ))
            )
          }
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col bg-white dark:bg-surface-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        {activeChatId ? (
          <ChatArea chatId={activeChatId} />
        ) : (
          <EmptyState
            icon={<MessageSquare size={48} />}
            title="Start a conversation"
            description="Create a new chat and ask your AI tutor anything about your study materials."
            action={<Button icon={<Plus size={16} />} onClick={() => setShowNewChat(true)}>New Chat</Button>}
          />
        )}
      </div>

      {/* New chat modal */}
      <Modal open={showNewChat} onClose={() => setShowNewChat(false)} title="New Chat">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Chat Title (optional)</label>
            <input className="input" placeholder="e.g. Chapter 3 Review" value={newChatTitle}
              onChange={(e) => setNewChatTitle(e.target.value)} />
          </div>
          <Select label="Link to Document (optional)" value={newChatDoc} onChange={setNewChatDoc}
            options={[{ value: "", label: "No document" }, ...readyDocs.map((d) => ({ value: String(d.id), label: d.title }))]} />
          {newChatDoc && (
            <p className="text-xs text-slate-400 flex items-center gap-1">
              <FileText size={12} /> AI will use this document as context for answers.
            </p>
          )}
          <div className="flex gap-3 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setShowNewChat(false)}>Cancel</Button>
            <Button className="flex-1" loading={createChat.isPending} onClick={handleCreateChat}>Start Chat</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ── Chat Area ─────────────────────────────────────────────────────────────────
function ChatArea({ chatId }: { chatId: number }) {
  const { data: chat, isLoading } = useChat(chatId);
  const sendMessage = useSendMessage();
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat?.messages]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || sendMessage.isPending) return;
    setInput("");
    try {
      await sendMessage.mutateAsync({ chatId, content: text });
    } catch {}
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  if (isLoading) return <div className="flex-1 flex items-center justify-center"><Spinner /></div>;
  if (!chat) return null;

  const messages: ChatMessage[] = chat.messages ?? [];

  return (
    <>
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2">
        <div className="w-7 h-7 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center">
          <Bot size={14} className="text-primary-600 dark:text-primary-400" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{chat.title}</p>
          {chat.document && <p className="text-xs text-slate-400 flex items-center gap-1"><FileText size={10} /> Document linked</p>}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-12 text-slate-400">
            <Bot size={40} className="mx-auto mb-3 opacity-40" />
            <p className="text-sm">Ask me anything about your study material!</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {["Explain the main concepts", "Create practice questions", "Give me a summary", "Explain like I'm a beginner"].map((s) => (
                <button key={s} onClick={() => setInput(s)}
                  className="text-xs px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-600 hover:border-primary-400 hover:text-primary-600 transition-colors">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((msg) => (
          <div key={msg.id} className={clsx("flex gap-3", msg.role === "user" ? "flex-row-reverse" : "flex-row")}>
            <div className={clsx("w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-white text-xs font-bold",
              msg.role === "user" ? "bg-primary-600" : "bg-slate-600")}>
              {msg.role === "user" ? <User size={14} /> : <Bot size={14} />}
            </div>
            <div className={clsx("max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed",
              msg.role === "user"
                ? "bg-primary-600 text-white rounded-tr-sm"
                : "bg-slate-100 dark:bg-surface-700 text-slate-800 dark:text-slate-200 rounded-tl-sm"
            )}>
              {msg.content}
            </div>
          </div>
        ))}
        {sendMessage.isPending && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center flex-shrink-0">
              <Bot size={14} className="text-white" />
            </div>
            <div className="bg-slate-100 dark:bg-surface-700 rounded-2xl rounded-tl-sm px-4 py-3">
              <div className="flex gap-1 items-center h-4">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-700">
        <div className="flex gap-2 items-end">
          <textarea
            className="input resize-none flex-1 min-h-[44px] max-h-32"
            placeholder="Ask your AI tutor anything… (Enter to send)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            rows={1}
          />
          <Button onClick={handleSend} loading={sendMessage.isPending} icon={<Send size={15} />} className="h-11 px-4 flex-shrink-0">
            Send
          </Button>
        </div>
      </div>
    </>
  );
}
