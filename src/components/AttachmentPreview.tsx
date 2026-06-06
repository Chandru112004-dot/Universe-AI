import React from "react";
import { X, FileText, ImageIcon, Music, Paperclip } from "lucide-react";
import { FileAttachment } from "../types";

interface AttachmentPreviewProps {
  attachments: FileAttachment[];
  onRemoveAttachment: (index: number) => void;
}

export default function AttachmentPreview({
  attachments,
  onRemoveAttachment,
}: AttachmentPreviewProps) {
  if (attachments.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2.5 px-4 py-2 border-t border-zinc-100 dark:border-zinc-800/60 bg-zinc-50/50 dark:bg-zinc-950/40 shrink-0">
      {attachments.map((file, idx) => {
        const isImage = file.type.startsWith("image/");
        const isAudio = file.type.startsWith("audio/");
        
        return (
          <div 
            key={idx} 
            className="group relative flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-2 pr-8 shadow-xs max-w-[200px]"
          >
            {/* Thumbnail preview */}
            <div className="w-8 h-8 rounded bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center shrink-0 overflow-hidden text-indigo-500">
              {isImage ? (
                <img 
                  src={file.data} 
                  alt="" 
                  className="w-full h-full object-cover" 
                />
              ) : isAudio ? (
                <Music className="w-4 h-4 animate-pulse" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
            </div>

            {/* Info */}
            <div className="min-w-0 max-w-[130px]">
              <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">{file.name}</div>
              <div className="text-[10px] text-zinc-400 truncate">{(file.size / 1024).toFixed(1)} KB</div>
            </div>

            {/* Remove */}
            <button
              id={`remove-attachment-${idx}`}
              onClick={() => onRemoveAttachment(idx)}
              className="absolute right-1 top-1 rounded-full p-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 opacity-80 hover:opacity-100 dark:hover:bg-zinc-700 transition"
              title="Delete attachment"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
