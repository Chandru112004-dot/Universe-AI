import React, { useState } from "react";
import { Plus, Trash2, Edit3, Check, X, Search, Crown, Sparkles, Settings, ShieldCheck, LogOut, MessageCircle } from "lucide-react";
import { Conversation, UserProfile } from "../types";

interface SidebarProps {
  conversations: Conversation[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onRenameChat: (id: string, newTitle: string) => Promise<void>;
  onDeleteChat: (id: string) => Promise<void>;
  userProfile: UserProfile | null;
  onOpenSettings: () => void;
  onOpenAdmin: () => void;
  onSignOut: () => void;
  isAdminUser: boolean;
}

export default function Sidebar({
  conversations,
  selectedId,
  onSelect,
  onNewChat,
  onRenameChat,
  onDeleteChat,
  userProfile,
  onOpenSettings,
  onOpenAdmin,
  onSignOut,
  isAdminUser,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);

  // Filter conversations
  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const startRenameInput = (e: React.MouseEvent, c: Conversation) => {
    e.stopPropagation();
    setEditingId(c.id);
    setEditTitle(c.title);
  };

  const handleSaveRename = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!editTitle.trim()) return;
    try {
      await onRenameChat(id, editTitle.trim());
    } catch (err) {
      console.error("Sidebar rename action failure:", err);
    } finally {
      setEditingId(null);
    }
  };

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(null);
  };

  const handleDeleteTrigger = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to permanently delete this chat thread and its message history?")) {
      setIsDeletingId(id);
      try {
        await onDeleteChat(id);
      } catch (err) {
        console.error("Sidebar delete action failure:", err);
      } finally {
        setIsDeletingId(null);
      }
    }
  };

  return (
    <aside className="w-80 h-full flex flex-col bg-zinc-950 text-zinc-100 border-r border-zinc-900 shrink-0 select-none">
      
      {/* Brand logo & New Chat BTN */}
      <div className="p-4 space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-md shadow-indigo-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="font-bold text-md tracking-tight">Universe AI</span>
          </div>

          {/* Premium badge */}
          {userProfile?.isPremium ? (
            <span className="inline-flex items-center gap-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-amber-500 text-[9px] font-bold px-1.5 py-0.5 uppercase tracking-wide">
              <Crown className="w-2.5 h-2.5 animate-pulse" /> Pro
            </span>
          ) : (
            <span className="inline-flex items-center rounded bg-zinc-800 text-zinc-400 text-[9px] font-bold px-1.5 py-0.5 uppercase tracking-wide">
              Free
            </span>
          )}
        </div>

        <button
          id="sidebar-new-chat-btn"
          onClick={onNewChat}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 text-xs font-bold shadow-md transition"
        >
          <Plus className="w-4 h-4" /> New Chat
        </button>
      </div>

      {/* Chat History Search */}
      <div className="px-4 pb-2 shrink-0">
        <div className="relative">
          <input
            id="sidebar-search-conversations"
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-1.5 pl-9 text-xs text-zinc-100 outline-none focus:border-zinc-700 transition"
          />
          <Search className="absolute left-3 top-2 w-3.5 h-3.5 text-zinc-500" />
        </div>
      </div>

      {/* Conversations Scrollbar */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5 min-h-0">
        <div className="text-[10px] font-bold text-zinc-500 px-3 uppercase tracking-wider mb-1.5 font-mono">CHATS HISTORY</div>
        
        {filteredConversations.length > 0 ? (
          filteredConversations.map((chat) => {
            const isSelected = chat.id === selectedId;
            const isEditing = chat.id === editingId;

            return (
              <div
                key={chat.id}
                onClick={() => !isEditing && onSelect(chat.id)}
                className={`group flex items-center justify-between rounded-xl p-2.5 text-xs cursor-pointer select-none transition ${isSelected && !isEditing ? "bg-zinc-900 text-white border border-zinc-800" : "text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-100"}`}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <MessageCircle className={`w-4 h-4 shrink-0 ${isSelected ? "text-indigo-400" : "text-zinc-600 group-hover:text-zinc-500"}`} />
                  
                  {isEditing ? (
                    <input
                      id={`edit-chat-title-input-${chat.id}`}
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      className="bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs rounded px-1.5 py-0.5 w-full outline-none focus:border-indigo-500"
                    />
                  ) : (
                    <span className="truncate text-[12px] font-medium font-sans">
                      {chat.title}
                    </span>
                  )}
                </div>

                {/* Actions indicators */}
                <div className="flex items-center gap-1.5 shrink-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition duration-150 pl-1">
                  {isEditing ? (
                    <>
                      <button
                        id={`save-chat-title-btn-${chat.id}`}
                        onClick={(e) => handleSaveRename(e, chat.id)}
                        className="p-0.5 hover:bg-zinc-800 rounded text-emerald-500"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        id={`cancel-chat-title-btn-${chat.id}`}
                        onClick={handleCancelRename}
                        className="p-0.5 hover:bg-zinc-800 rounded text-rose-400"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        id={`rename-chat-btn-${chat.id}`}
                        onClick={(e) => startRenameInput(e, chat)}
                        className="p-0.5 hover:bg-zinc-800 rounded hover:text-zinc-100 text-zinc-500"
                        title="Rename conversation"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        id={`delete-chat-btn-${chat.id}`}
                        disabled={isDeletingId === chat.id}
                        onClick={(e) => handleDeleteTrigger(e, chat.id)}
                        className="p-0.5 hover:bg-zinc-800 rounded hover:text-rose-400 text-zinc-500"
                        title="Delete conversation"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-zinc-600 text-center py-8 text-xs italic">
            No chats created yet.
          </div>
        )}
      </div>

      {/* Admin Quick Panel Switch & Settings Profile Footer */}
      <div className="p-3 bg-zinc-950/60 border-t border-zinc-900 shrink-0 space-y-2.5">
        
        {/* Admin Shortcut */}
        {isAdminUser && (
          <button
            id="sidebar-admin-dashboard-btn"
            onClick={onOpenAdmin}
            className="w-full flex items-center justify-between rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20 px-3 py-2 text-xs font-bold transition duration-150 animate-pulse-hover"
          >
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-400" /> Admin Console
            </span>
            <span className="text-[9px] font-mono bg-indigo-400 text-zinc-950 px-1.5 py-0.5 rounded-sm uppercase font-bold tracking-wider">LIVE</span>
          </button>
        )}

        {/* User Card */}
        {userProfile && (
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              {userProfile.photoURL ? (
                <img src={userProfile.photoURL} alt="" className="w-8 h-8 rounded-full border border-zinc-800 object-cover" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center font-bold text-zinc-400 text-xs shrink-0 select-none">
                  {userProfile.displayName ? userProfile.displayName.charAt(0) : userProfile.email.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <span className="text-xs font-bold text-zinc-200 block truncate leading-tight">
                  {userProfile.displayName || "SaaS User"}
                </span>
                <span className="text-[10px] text-zinc-500 block truncate leading-none">
                  {userProfile.email}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                id="sidebar-open-settings-btn"
                onClick={onOpenSettings}
                className="p-1.5 hover:bg-zinc-900 hover:text-zinc-100 text-zinc-500 rounded-lg transition"
                title="Account Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                id="sidebar-signout-btn"
                onClick={onSignOut}
                className="p-1.5 hover:bg-zinc-900 hover:text-rose-450 text-zinc-500 rounded-lg transition"
                title="Log Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

    </aside>
  );
}
