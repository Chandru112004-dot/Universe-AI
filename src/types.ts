export enum ModelName {
  GEMINI_3_5_FLASH = "gemini-3.5-flash",
  GEMINI_3_1_FLASH_LITE = "gemini-3.1-flash-lite",
  GEMINI_3_1_PRO_PREVIEW = "gemini-3.1-pro-preview",
  GEMINI_2_5_FLASH_IMAGE = "gemini-2.5-flash-image"
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  isPremium: boolean;
  systemInstruction?: string;
  userApiKey?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FileAttachment {
  name: string;
  type: string;
  size: number;
  data: string; // Base64 encoded data OR extracted text for text-based attachments
}

export interface Message {
  id: string;
  conversationId: string;
  ownerId: string;
  role: "user" | "model";
  content: string;
  fileAttachments?: string; // Serialized string of file attachments
  createdAt: string;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  systemInstruction?: string;
  modelName: string;
  isShared: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChatbotPersona {
  id: string;
  name: string;
  description: string;
  icon: string;
  systemInstruction: string;
  suggestedPrompts: string[];
}

export interface AnalyticsMetrics {
  totalChats: number;
  totalMessages: number;
  totalPremiumUsers: number;
  tokenCountUsage: number;
  topPersonas: { name: string; count: number }[];
}
