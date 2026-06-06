import { useState } from "react";
import { X, Share2, Copy, Check, ExternalLink, Globe } from "lucide-react";
import { Conversation } from "../types";

interface ShareModalProps {
  conversation: Conversation;
  onUpdateConversation: (updates: Partial<Conversation>) => Promise<void>;
  onClose: () => void;
}

export default function ShareModal({
  conversation,
  onUpdateConversation,
  onClose,
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  // Generate public sharing address
  const shareUrl = `${window.location.origin}/share/${conversation.id}`;

  const handleToggleShare = async () => {
    setIsUpdating(true);
    try {
      await onUpdateConversation({
        isShared: !conversation.isShared,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error("Failed to toggle sharing status:", err);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl transition-all">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 p-5">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-indigo-500 animate-pulse" />
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 font-sans">Share Conversation</h2>
          </div>
          <button 
            id="close-share-modal"
            onClick={onClose} 
            className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          <div className="flex items-start gap-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 p-4 border border-zinc-100 dark:border-zinc-800/80">
            <Globe className="w-5 h-5 text-zinc-400 dark:text-zinc-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">Public Link Sharing</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Turning on link sharing makes this entire chat thread and its attachments viewable via public link. Only you can write new messages.
              </p>
            </div>
          </div>

          {/* Toggle Sharing Status */}
          <div className="flex items-center justify-between py-2">
            <div>
              <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                {conversation.isShared ? "Sharing is Enabled" : "Sharing is Disabled"}
              </span>
              <p className="text-xs text-zinc-500">
                {conversation.isShared ? "Anyone with link can view" : "Only you can see this chat"}
              </p>
            </div>
            <button
              id="toggle-share-active-btn"
              disabled={isUpdating}
              onClick={handleToggleShare}
              className={`rounded-full px-4 py-2 text-xs font-semibold shadow-xs transition-all ${
                conversation.isShared 
                  ? "bg-rose-500/10 text-rose-500 hover:bg-rose-500/20" 
                  : "bg-indigo-600 text-white hover:bg-indigo-700"
              }`}
            >
              {isUpdating ? "Saving..." : conversation.isShared ? "Stop Sharing" : "Enable Sharing"}
            </button>
          </div>

          {/* Share Link display container */}
          {conversation.isShared && (
            <div className="space-y-2 animate-fade-in">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">Public Shareable URL</label>
              <div className="flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-1 pl-3">
                <span className="text-xs text-zinc-500 truncate select-all flex-1 pr-2">{shareUrl}</span>
                <button
                  id="copy-share-url-btn"
                  onClick={handleCopyLink}
                  className="rounded-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 p-2 transition shrink-0"
                  title="Copy link to clipboard"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                </button>
                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-md bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 hover:opacity-90 p-2 transition shrink-0"
                  title="Open shared page"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
