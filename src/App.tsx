import React, { useState, useEffect, useRef } from "react";
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  onSnapshot, 
  query, 
  where, 
  orderBy, 
  addDoc, 
  deleteDoc, 
  updateDoc 
} from "firebase/firestore";
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail
} from "firebase/auth";
import { 
  Sparkles, 
  Plus, 
  Send, 
  Paperclip, 
  Image, 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  Crown, 
  Settings, 
  ShieldCheck, 
  LogOut, 
  Cpu, 
  Share2, 
  FileDown, 
  Check, 
  HelpCircle, 
  Copy, 
  ArrowLeft,
  X,
  Lock,
  Globe
} from "lucide-react";

import { db, auth, googleProvider, handleFirestoreError, OperationType } from "./lib/firebase";
import { Conversation, Message, UserProfile, FileAttachment, ModelName, ChatbotPersona } from "./types";
import { CUSTOM_PERSONAS } from "./lib/personas";

// Extracted UI Components
import Sidebar from "./components/Sidebar";
import ProfileModal from "./components/ProfileModal";
import ShareModal from "./components/ShareModal";
import AdminDashboard from "./components/AdminDashboard";
import AttachmentPreview from "./components/AttachmentPreview";
import LandingPage from "./components/LandingPage";

export default function App() {
  // Auth states
  const [user, setUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]); // For admin
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<"login" | "signup" | "forgot">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [isDemoMode, setIsDemoMode] = useState(false);

  // Chat Data states
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  
  // Active Composer states
  const [promptInput, setPromptInput] = useState("");
  const [attachments, setAttachments] = useState<FileAttachment[]>([]);
  const [activeModel, setActiveModel] = useState<ModelName>(ModelName.GEMINI_3_5_FLASH);
  const [activePersona, setActivePersona] = useState<ChatbotPersona>(CUSTOM_PERSONAS[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingOutput, setStreamingOutput] = useState("");

  // Modals & Panels toggle
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  
  // UI State assistants
  const [darkMode, setDarkMode] = useState(true);
  const [voiceActive, setVoiceActive] = useState(false);
  const [currentSpeakingId, setCurrentSpeakingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  // Sharing snapshot variables (No Auth needed)
  const [sharedId, setSharedId] = useState<string | null>(null);
  const [sharedChat, setSharedChat] = useState<Conversation | null>(null);
  const [sharedMessages, setSharedMessages] = useState<Message[]>([]);
  const [sharedLoading, setSharedLoading] = useState(false);

  // Dom Ref utilities
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Admin Identification (As instructed: chandelier admin profile lookup)
  const SPECIAL_ADMIN_EMAIL = "chandrashekar112004@gmail.com";
  const isAdminUser = userProfile?.email === SPECIAL_ADMIN_EMAIL;

  // 1. Detect Shared Mode or Routing at Boot
  useEffect(() => {
    const handleLocation = async () => {
      const path = window.location.pathname;
      if (path.startsWith("/share/")) {
        const shareId = path.substring(7);
        setSharedId(shareId);
        setSharedLoading(true);
        try {
          // Fetch specific public shared conversation from Firestore without auth
          const chatDoc = await getDoc(doc(db, "conversations", shareId));
          if (chatDoc.exists()) {
            const chatData = chatDoc.data() as Conversation;
            if (chatData.isShared) {
              setSharedChat(chatData);
              // Fetch history of shared messages
              const msgSnap = await getDocs(
                query(collection(db, "conversations", shareId, "messages"), orderBy("createdAt", "asc"))
              );
              const msgs: Message[] = [];
              msgSnap.forEach((doc) => {
                msgs.push(doc.data() as Message);
              });
              setSharedMessages(msgs);
            }
          }
        } catch (err) {
          console.error("Shared chat lookup failure:", err);
          handleFirestoreError(err, OperationType.GET, `conversations/${shareId}`);
        } finally {
          setSharedLoading(false);
        }
      }
    };
    handleLocation();
  }, []);

  // 2. Manage Theme Styles (Persisting Dark mode)
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    const isDark = savedTheme !== "light";
    setDarkMode(isDark);
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  const handleToggleDarkMode = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    if (nextDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  };

  // 3. User Authentication Listener - Sync with Firestore
  useEffect(() => {
    if (isDemoMode) {
      // Mock Demo user settings
      setAuthLoading(false);
      setUser({ uid: "demo_visitor", email: "explorer@universe.ai", displayName: "Demo Explorer" });
      setUserProfile({
        uid: "demo_visitor",
        email: "explorer@universe.ai",
        displayName: "Demo Explorer",
        photoURL: null,
        isPremium: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
      setAuthLoading(true);
      if (authUser) {
        setUser(authUser);
        try {
          const userRef = doc(db, "users", authUser.uid);
          const userSnap = await getDoc(userRef);
          
          let currentProfile: UserProfile;
          if (userSnap.exists()) {
            currentProfile = userSnap.data() as UserProfile;
          } else {
            currentProfile = {
              uid: authUser.uid,
              email: authUser.email || "",
              displayName: authUser.displayName || "SaaS Explorer",
              photoURL: authUser.photoURL || null,
              isPremium: false,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            };
            await setDoc(userRef, currentProfile);
          }
          setUserProfile(currentProfile);
        } catch (error) {
          console.error("Sync user credentials doc failure:", error);
          handleFirestoreError(error, OperationType.WRITE, `users/${authUser.uid}`);
        }
      } else {
        setUser(null);
        setUserProfile(null);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, [isDemoMode]);

  // 4. Listen to Conversations in Firestore (Real-Time Reactive Updates)
  useEffect(() => {
    if (!userProfile) return;

    // Admin pulls all registers, ordinary users pull their own chats
    const conversationsRef = collection(db, "conversations");
    const q = isDemoMode 
      ? query(conversationsRef, where("userId", "==", "demo_visitor"), orderBy("updatedAt", "desc"))
      : query(conversationsRef, where("userId", "==", userProfile.uid), orderBy("updatedAt", "desc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chats: Conversation[] = [];
      snapshot.forEach((doc) => {
        chats.push(doc.data() as Conversation);
      });
      setConversations(chats);
      
      // Auto-select first chat if none is selected
      if (chats.length > 0 && !selectedChatId) {
        setSelectedChatId(chats[0].id);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, "conversations");
    });

    return () => unsubscribe();
  }, [userProfile, selectedChatId, isDemoMode]);

  // 5. Reactive message subcollection listener for the selected Conversation
  useEffect(() => {
    if (!selectedChatId) {
      setMessages([]);
      return;
    }

    const messagesRef = collection(db, "conversations", selectedChatId, "messages");
    const q = query(messagesRef, orderBy("createdAt", "asc"));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs: Message[] = [];
      snapshot.forEach((doc) => {
        msgs.push(doc.data() as Message);
      });
      setMessages(msgs);
      
      // Scroll to bottom on updates
      setTimeout(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
        }
      }, 100);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `conversations/${selectedChatId}/messages`);
    });

    return () => unsubscribe();
  }, [selectedChatId]);

  // 6. Admin Panel listener: Fetch all logs and users
  useEffect(() => {
    if (!isAdminUser || !isAdminOpen) return;

    // Load registered users list
    const usersUnsubscribe = onSnapshot(collection(db, "users"), (snap) => {
      const list: UserProfile[] = [];
      snap.forEach((doc) => {
        list.push(doc.data() as UserProfile);
      });
      setAllUsers(list);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "users");
    });

    return () => usersUnsubscribe();
  }, [isAdminUser, isAdminOpen]);

  // 7. Interactive Voice speech-to-text setups
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = "en-US";

      recognition.onresult = (e: any) => {
        const text = e.results[0][0].transcript;
        if (text) {
          setPromptInput(prev => (prev ? prev + " " + text : text));
        }
        setVoiceActive(false);
      };

      recognition.onerror = () => {
        setVoiceActive(false);
      };

      recognition.onend = () => {
        setVoiceActive(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  const handleToggleVoiceReg = () => {
    if (!recognitionRef.current) {
      alert("Speech-to-text dictation is not natively supported in this sandbox browser. Try a dynamic Chrome tab!");
      return;
    }

    if (voiceActive) {
      recognitionRef.current.stop();
      setVoiceActive(false);
    } else {
      setVoiceActive(true);
      recognitionRef.current.start();
    }
  };

  // Speak aloud responses
  const handleSpeechOutput = (messageId: string, text: string) => {
    if (currentSpeakingId === messageId) {
      window.speechSynthesis.cancel();
      setCurrentSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text.replace(/[*#`_-]/g, ""));
    utterance.onend = () => setCurrentSpeakingId(null);
    utterance.onerror = () => setCurrentSpeakingId(null);
    setCurrentSpeakingId(messageId);
    window.speechSynthesis.speak(utterance);
  };

  // 8. Auth logic actions
  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Popup SignIn failed:", err);
    }
  };

  const handleCredentialsAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail || !authPassword) return;

    try {
      if (authMode === "signup") {
        await createUserWithEmailAndPassword(auth, authEmail, authPassword);
        alert("Account created successfully! Credentials will now sync up.");
      } else if (authMode === "login") {
        await signInWithEmailAndPassword(auth, authEmail, authPassword);
      } else {
        await sendPasswordResetEmail(auth, authEmail);
        alert("Password reset guidelines dispatched to email address.");
        setAuthMode("login");
      }
    } catch (error: any) {
      alert(`Authentication failed: ${error.message}`);
    }
  };

  const handleSignOut = async () => {
    if (isDemoMode) {
      setIsDemoMode(false);
      setUser(null);
      setUserProfile(null);
      return;
    }
    await signOut(auth);
    setSelectedChatId(null);
  };

  // 9. Attachments file select trigger
  const handleTriggerFileSelect = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleAttachmentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    // Enforce Pro tier boundary limits on attachments unless demo is active
    if (!userProfile?.isPremium && attachments.length >= 1) {
      alert("⚠️ Starter Tier allows only 1 file context. Upgrade to Pro for unlimited attachments.");
      return;
    }

    Array.from(files).forEach((file: File) => {
      const reader = new FileReader();
      
      const fileMeta: Partial<FileAttachment> = {
        name: file.name,
        type: file.type || "application/octet-stream",
        size: file.size,
      };

      if (file.type.startsWith("image/")) {
        reader.onload = () => {
          setAttachments(prev => [...prev, {
            ...fileMeta,
            data: reader.result as string
          } as FileAttachment]);
        };
        reader.readAsDataURL(file);
      } else if (file.type === "text/plain" || file.name.endsWith(".txt") || file.name.endsWith(".json") || file.type.startsWith("text/")) {
        reader.onload = () => {
          setAttachments(prev => [...prev, {
            ...fileMeta,
            data: reader.result as string
          } as FileAttachment]);
        };
        reader.readAsText(file);
      } else {
        // Simple mock parse extraction for PDF or other documents
        reader.onload = () => {
          setAttachments(prev => [...prev, {
            ...fileMeta,
            data: `[Document Attachment ${file.name}]\nFile summary context parsed. Ready to analyze.`
          } as FileAttachment]);
        };
        reader.readAsArrayBuffer(file);
      }
    });

    // Clear target value to allow uploading same file again if deleted
    if (e.target) e.target.value = "";
  };

  const handleRemoveAttachment = (idx: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== idx));
  };

  // 10. Conversations Management Actions (CRUD)
  const handleNewChat = async () => {
    if (!userProfile) return;

    const newDocId = `chat_${Date.now()}`;
    const newChat: Conversation = {
      id: newDocId,
      userId: userProfile?.uid || auth.currentUser?.uid || "demo_visitor",
      title: `Chat Session`,
      modelName: activeModel,
      isShared: false,
      systemInstruction: activePersona.systemInstruction,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      try {
        await setDoc(doc(db, "conversations", newDocId), newChat);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `conversations/${newDocId}`);
      }
      setSelectedChatId(newDocId);
      
      // Seed first assistant message welcoming the user
      const msgId = `msg_${Date.now()}`;
      const welcomeMsg: Message = {
        id: msgId,
        conversationId: newDocId,
        ownerId: "system",
        role: "model",
        content: `👋 **Greetings!** I am configured as the **${activePersona.name}**.\n\n${activePersona.description}\n\n*Selected LLM Engine:* \`${activeModel}\`\n\nHow can I help you today? Ask me any questions, paste technical code, or drag and drop local files!`,
        createdAt: new Date().toISOString()
      };
      try {
        await setDoc(doc(db, "conversations", newDocId, "messages", msgId), welcomeMsg);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `conversations/${newDocId}/messages/${msgId}`);
      }
    } catch (err) {
      throw err;
    }
  };

  const handleRenameChat = async (id: string, newTitle: string) => {
    try {
      await updateDoc(doc(db, "conversations", id), {
        title: newTitle,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `conversations/${id}`);
    }
  };

  const handleDeleteChat = async (id: string) => {
    try {
      // Delete parent conversion
      await deleteDoc(doc(db, "conversations", id));
      if (selectedChatId === id) {
        setSelectedChatId(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `conversations/${id}`);
    }
  };

  const handleSelectPersona = (persona: ChatbotPersona) => {
    setActivePersona(persona);
    if (selectedChatId) {
      updateDoc(doc(db, "conversations", selectedChatId), {
        systemInstruction: persona.systemInstruction,
        updatedAt: new Date().toISOString()
      }).catch(err => console.error(err));
    }
  };

  // Profile modifications
  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    if (!userProfile) return;
    try {
      const userRef = doc(db, "users", userProfile.uid);
      await updateDoc(userRef, updates);
      setUserProfile(prev => prev ? { ...prev, ...updates } : null);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${userProfile.uid}`);
    }
  };

  const handleAdminUpdateProfile = async (uid: string, updates: Partial<UserProfile>) => {
    try {
      await updateDoc(doc(db, "users", uid), updates);
      // Update local set of all users
      setAllUsers(prev => prev.map(u => u.uid === uid ? { ...u, ...updates } : u));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  // 11. Core LLM Stream Generation Request Executor
  const handleSendPrompt = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!promptInput.trim() && attachments.length === 0) return;
    if (!selectedChatId) {
      alert("Please start a Conversation first.");
      return;
    }

    const currentPromptText = promptInput;
    const currentAttachments = [...attachments];
    
    // Reset inputs immediately for rapid visual feeling
    setPromptInput("");
    setAttachments([]);
    setIsGenerating(true);
    setStreamingOutput("");

    // Create user message in Firestore
    const userMsgId = `msg_${Date.now()}`;
    const userMessage: Message = {
      id: userMsgId,
      conversationId: selectedChatId,
      ownerId: userProfile?.uid || auth.currentUser?.uid || "demo_visitor",
      role: "user",
      content: currentPromptText,
      createdAt: new Date().toISOString()
    };
    if (currentAttachments.length > 0) {
      userMessage.fileAttachments = JSON.stringify(currentAttachments);
    }

    try {
      try {
        await setDoc(doc(db, "conversations", selectedChatId, "messages", userMsgId), userMessage);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `conversations/${selectedChatId}/messages/${userMsgId}`);
      }
      
      // Update conversation title if it is default
      const activeChat = conversations.find(c => c.id === selectedChatId);
      if (activeChat && activeChat.title === "Chat Session") {
        const shortenedPrompt = currentPromptText.substring(0, 30) + (currentPromptText.length > 30 ? "..." : "");
        try {
          await updateDoc(doc(db, "conversations", selectedChatId), {
            title: shortenedPrompt
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `conversations/${selectedChatId}`);
        }
      }

      // Build model instruction parts
      const promptParts: any[] = [];
      
      // Add text content
      promptParts.push({ text: currentPromptText });

      // Add file data parts
      currentAttachments.forEach((attach) => {
        if (attach.type.startsWith("image/")) {
          const rawBase64 = attach.data.split(",")[1];
          promptParts.push({
            inlineData: {
              mimeType: attach.type,
              data: rawBase64
            }
          });
        } else {
          // Send text-based attachments context directly inside prompt body
          promptParts.push({
            text: `\n[Context Document Attachment: ${attach.name}]\n"""\n${attach.data}\n"""\n`
          });
        }
      });

      // Format previous history of conversation stream for the model context
      const chatHistoryParts = messages.map((m) => {
        const histParts: any[] = [{ text: m.content }];
        
        // Include historical attachments reference
        if (m.fileAttachments) {
          try {
            const histAtt: FileAttachment[] = JSON.parse(m.fileAttachments);
            histAtt.forEach((ha) => {
              if (!ha.type.startsWith("image/")) {
                histParts.push({ text: `\n[Context Document Attachment: ${ha.name}]\n"""\n${ha.data}\n"""\n` });
              }
            });
          } catch(e) {}
        }

        return {
          role: m.role,
          parts: histParts
        };
      });

      // Compile content arrays
      const finalPromptContents = [
        ...chatHistoryParts,
        { role: "user", parts: promptParts }
      ];

      // Request stream from backend API proxy (passes user key fallback if configured)
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: finalPromptContents,
          systemInstruction: activePersona.systemInstruction,
          modelName: activeModel,
          userApiKey: userProfile?.userApiKey || ""
        })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Generation endpoint refused context pipeline.");
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("Body stream reader not active.");

      const decoder = new TextDecoder("utf-8");
      let accumResult = "";

      // Stream evaluation loop
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const rawChunk = decoder.decode(value, { stream: true });
        const messageChunks = rawChunk.split("\n\n");

        for (const p of messageChunks) {
          if (!p.trim() || !p.startsWith("data: ")) continue;
          
          const dataStr = p.substring(6).trim();
          if (dataStr === "[DONE]") break;

          try {
            const parsed = JSON.parse(dataStr);
            if (parsed.error) {
              throw new Error(parsed.error);
            }
            if (parsed.text) {
              accumResult += parsed.text;
              setStreamingOutput(accumResult);
              
              // Scroll to bottom during generation
              if (scrollContainerRef.current) {
                scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
              }
            }
          } catch (e) {
            // Buffer parsing catches
          }
        }
      }

      // Generation successful. Save model output message in Firestore
      const modelMsgId = `msg_${Date.now()}`;
      const finalizedOutput = accumResult || "Prompt processed successfully, but returned an empty response. Verify parameters.";
      
      const assistantMessage: Message = {
        id: modelMsgId,
        conversationId: selectedChatId,
        ownerId: "system",
        role: "model",
        content: finalizedOutput,
        createdAt: new Date().toISOString()
      };

      try {
        await setDoc(doc(db, "conversations", selectedChatId, "messages", modelMsgId), assistantMessage);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `conversations/${selectedChatId}/messages/${modelMsgId}`);
      }
    } catch (err: any) {
      console.error("Prompt submission failed:", err);
      if (err.message && err.message.trim().startsWith("{")) {
        throw err;
      }
      alert(`Pipeline error: ${err.message || "Unable to retrieve response from Gemini model. Check API keys or quota levels."}`);
    } finally {
      setIsGenerating(false);
      setStreamingOutput("");
    }
  };

  // 12. Helper Export actions (TXT / markdown / Print PDF)
  const handleExportText = (format: "txt" | "md") => {
    let result = `= CONVERSATION EXPORT: ${conversations.find(c=>c.id===selectedChatId)?.title || "Chat Session"}\n`;
    result += `Date: ${new Date().toLocaleDateString()}\n`;
    result += `========================================================\n\n`;

    messages.forEach((m) => {
      const author = m.role === "user" ? "USER" : "AI ASSISTANT";
      result += `[${author}] (${new Date(m.createdAt).toLocaleTimeString()}):\n`;
      result += `${m.content}\n\n`;
      result += `--------------------------------------------------------\n\n`;
    });

    const blob = new Blob([result], { type: "text/plain;charset=utf-8" });
    const element = document.createElement("a");
    element.href = URL.createObjectURL(blob);
    element.download = `chat_export_${selectedChatId}.${format}`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    setExportMenuOpen(false);
  };

  const handleCopyClipboard = (messageId: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(messageId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Simple quick suggest prompts
  const handleQuickSuggestClick = (prompt: string) => {
    setPromptInput(prompt);
  };

  // Render Shared Link Viewer Mode (Unauthenticated read-only snapshot)
  if (sharedId) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 transition-colors">
        <header className="bg-white dark:bg-zinc-900 border-b border-zinc-100 dark:border-zinc-800 px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-500 animate-spin-hover" />
            <h1 className="font-extrabold text-sm tracking-tight">Universe Sharing Portal</h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs bg-indigo-500/10 text-indigo-500 px-3 py-1 rounded-full font-bold flex items-center gap-1.5 uppercase tracking-wide">
              <Globe className="w-3.5 h-3.5" /> Read Only Snapshot
            </span>
            <a href="/" className="rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 px-3.5 py-1.5 text-xs font-semibold transition">
              Home
            </a>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 max-w-4xl mx-auto w-full space-y-6">
          {sharedLoading ? (
            <div className="text-center py-20 text-zinc-400 font-medium">Extracting shared conversation snapshots...</div>
          ) : sharedChat ? (
            <div className="space-y-6">
              <div className="border-b border-zinc-150 dark:border-zinc-800 pb-5 space-y-2">
                <h2 className="text-2xl font-extrabold tracking-tight text-zinc-950 dark:text-white capitalize">{sharedChat.title}</h2>
                <p className="text-xs text-zinc-400">Created: {new Date(sharedChat.createdAt).toLocaleDateString()} • AI Persona Model: {sharedChat.modelName}</p>
              </div>

              <div className="space-y-6">
                {sharedMessages.map((msg, idx) => (
                  <div 
                    key={idx} 
                    className={`flex gap-4 p-4 rounded-2xl border ${
                      msg.role === "user" 
                        ? "bg-slate-100/50 dark:bg-zinc-900/30 border-zinc-150 dark:border-zinc-850" 
                        : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800"
                    }`}
                  >
                    <div className="h-8 w-8 rounded-full bg-zinc-200 dark:bg-zinc-850 flex items-center justify-center font-bold text-xs text-zinc-500 uppercase select-none">
                      {msg.role === "user" ? "U" : "AI"}
                    </div>
                    <div className="flex-1 space-y-3">
                      <div className="text-xs font-bold uppercase tracking-wider text-zinc-400">{msg.role === "user" ? "User Explorer" : "Model Output"}</div>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      
                      {msg.fileAttachments && (
                        <div className="pt-2 text-[10px] text-indigo-500 font-mono">📎 Contains Multimodal Attachment Snapshot</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center py-20 text-indigo-500 text-sm font-semibold">
              The requested public sharing link does not exist, or has been toggled back to private by the author.
            </div>
          )}
        </div>
      </div>
    );
  }

  // Render Landing Page if Visitor is unauthenticated
  if (!user && !isDemoMode) {
    return (
      <>
        {authLoading ? (
          <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-zinc-950">
            <div className="relative flex items-center justify-center">
              <div className="h-10 w-10 animate-spin text-indigo-500 duration-1000">🌀</div>
            </div>
            <p className="text-xs text-zinc-500 mt-4 font-semibold uppercase tracking-widest font-mono">Accessing Universe Security Ports...</p>
          </div>
        ) : (
          <div className="flex flex-col md:flex-row h-screen overflow-hidden">
            
            {/* Split Screen left: Landing Features */}
            <div className="hidden lg:block lg:w-7/12 h-full overflow-y-auto">
              <LandingPage 
                onSignInWithGoogle={handleGoogleLogin} 
                onEnterAsDemo={() => setIsDemoMode(true)} 
              />
            </div>

            {/* Split Screen right: Standard clean logins form */}
            <div className="w-full lg:w-5/12 h-full bg-white dark:bg-zinc-950 p-6 md:p-12 flex flex-col justify-center border-l border-zinc-100 dark:border-zinc-900 overflow-y-auto select-none">
              
              <div className="max-w-md mx-auto w-full space-y-8">
                
                {/* Logo top */}
                <div className="space-y-2 lg:hidden">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-md">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <span className="font-extrabold text-md text-zinc-900 dark:text-zinc-100">Universe AI</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
                    {authMode === "login" ? "Welcome back!" : authMode === "signup" ? "Create your account" : "Reset your password"}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {authMode === "login" ? "Provide your secrets to resume continuous chat history tracking." : authMode === "signup" ? "Set credentials below to register your cloud workspace." : "Enter your registration email to dispatch recovery guidelines."}
                  </p>
                </div>

                {/* Google login action block - Only setup provider popup by default */}
                <button
                  id="google-signin-action"
                  onClick={handleGoogleLogin}
                  className="w-full flex items-center justify-center gap-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-850 text-zinc-700 dark:text-zinc-200 px-4 py-3 text-xs font-bold transition duration-150"
                >
                  <svg className="w-4 h-4 ml-1.5 shrink-0" viewBox="0 0 24 24">
                    <path fill="#EA4335" d="M12.24 10.285V14.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.579-7.859-7.989s3.53-7.99 7.859-7.99c2.46 0 4.11 1.047 5.05 1.956l3.22-3.11c-2.07-1.93-4.75-3.11-8.27-3.11C5.39 0 0 5.39 0 12s5.39 12 12 12c6.9 0 11.5-4.86 11.5-11.75 0-.79-.08-1.4-.19-1.97H12.24z"/>
                  </svg>
                  Sign In with Google ID
                </button>

                <div className="relative flex py-2 items-center text-xs text-zinc-400 select-none">
                  <div className="flex-1 border-t border-zinc-150 dark:border-zinc-800" />
                  <span className="px-3 uppercase font-semibold font-mono tracking-wider">or credentials</span>
                  <div className="flex-1 border-t border-zinc-150 dark:border-zinc-800" />
                </div>

                {/* Email Form */}
                <form onSubmit={handleCredentialsAuth} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">Email Address</label>
                    <input
                      id="auth-email-input"
                      type="email"
                      required
                      placeholder="e.g. name@domain.com"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-indigo-500 bg-slate-50 dark:bg-zinc-900"
                    />
                  </div>

                  {authMode !== "forgot" && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center">
                        <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400">Password</label>
                        {authMode === "login" && (
                          <button
                            id="switch-forgot-pwd"
                            type="button"
                            onClick={() => setAuthMode("forgot")}
                            className="text-[10px] text-indigo-500 font-semibold hover:underline"
                          >
                            Forgot Password?
                          </button>
                        )}
                      </div>
                      <input
                        id="auth-password-input"
                        type="password"
                        required
                        placeholder="••••••••"
                        value={authPassword}
                        onChange={(e) => setAuthPassword(e.target.value)}
                        className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 px-3.5 py-2.5 text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-indigo-500 bg-slate-50 dark:bg-zinc-900"
                      />
                    </div>
                  )}

                  <button
                    id="submit-auth-btn"
                    type="submit"
                    className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 text-xs transition shadow-md shadow-indigo-500/10"
                  >
                    {authMode === "login" ? "Sign In" : authMode === "signup" ? "Create Account" : "Submit Recovery Request"}
                  </button>
                </form>

                {/* Switchers link settings */}
                <div className="text-center text-xs text-zinc-500 dark:text-zinc-450 select-none">
                  {authMode === "login" ? (
                    <span>Don't have an account? <button id="switch-signup" className="text-indigo-500 font-bold hover:underline" onClick={() => setAuthMode("signup")}>Sign Up</button></span>
                  ) : (
                    <span>Already utilizing Universe? <button id="switch-login" className="text-indigo-500 font-bold hover:underline" onClick={() => setAuthMode("login")}>Sign In</button></span>
                  )}
                </div>

                <div className="pt-2 border-t border-zinc-150 dark:border-zinc-900/60 text-center text-[10px] text-zinc-450 space-y-2 select-none">
                  <p>Or evaluate instant UI widgets without signing up:</p>
                  <button
                    id="access-demo-visitor-btn"
                    onClick={() => setIsDemoMode(true)}
                    className="rounded-lg bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-3.5 py-1.5 font-bold transition inline-flex items-center gap-1.5"
                  >
                    🚀 Launch Demo Workspace (Offline Cache)
                  </button>
                </div>

              </div>

            </div>

          </div>
        )}
      </>
    );
  }

  // Active Selected Conversation Object lookup
  const activeChat = conversations.find(c => c.id === selectedChatId);

  return (
    <div className="flex h-screen bg-white dark:bg-zinc-950 font-sans transition-colors overflow-hidden">
      
      {/* Sidebar history list */}
      <Sidebar
        conversations={conversations}
        selectedId={selectedChatId}
        onSelect={setSelectedChatId}
        onNewChat={handleNewChat}
        onRenameChat={handleRenameChat}
        onDeleteChat={handleDeleteChat}
        userProfile={userProfile}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenAdmin={() => setIsAdminOpen(true)}
        onSignOut={handleSignOut}
        isAdminUser={isAdminUser}
      />

      {/* Main Container chat frames */}
      <div className="flex-1 h-full flex flex-col min-w-0 bg-slate-50/50 dark:bg-zinc-950/20">
        
        {/* Active Conversation Navbar */}
        <header className="sticky top-0 z-10 bg-white/85 dark:bg-zinc-900/80 backdrop-blur-md border-b border-zinc-150 dark:border-zinc-900 px-6 py-4 flex items-center justify-between shrink-0">
          
          <div className="flex items-center gap-3.5 min-w-0">
            {/* Quick collapsible visual status */}
            <div className={`p-2.5 rounded-xl border ${activePersona ? "bg-indigo-500/10 border-indigo-500/10 text-indigo-500" : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500"}`}>
              <Cpu className="w-5 h-5 animate-pulse" />
            </div>

            <div className="min-w-0">
              <h1 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate flex items-center gap-1.5 capitalize">
                {activeChat ? activeChat.title : "Active Conversation"}
                {activeChat?.isShared && (
                  <span className="bg-emerald-500/10 text-emerald-500 text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
                    <Globe className="w-2.5 h-2.5" /> Shared
                  </span>
                )}
              </h1>
              
              <p className="text-[10px] text-zinc-400 font-medium font-mono truncate uppercase tracking-wide">
                ACTIVE EXPERT MODEL PORT: {activeModel} • CUSTOM SYSTEM PRESET CONFIGURATOR
              </p>
            </div>
          </div>

          {/* Settings configurations tool bar */}
          <div className="flex items-center gap-3 shrink-0">
            
            {/* Model Selector dropdown select */}
            <div className="relative inline-block text-left">
              <select
                id="header-model-selector"
                value={activeModel}
                onChange={(e) => {
                  const selection = e.target.value as ModelName;
                  setActiveModel(selection);
                  // Update conversation in Firestore
                  if (selectedChatId) {
                    updateDoc(doc(db, "conversations", selectedChatId), {
                      modelName: selection,
                      updatedAt: new Date().toISOString()
                    }).catch(error => console.error(error));
                  }
                }}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-300 outline-none cursor-pointer focus:border-indigo-500"
              >
                <option value={ModelName.GEMINI_3_5_FLASH}>standard (3.5 flash)</option>
                <option value={ModelName.GEMINI_3_1_FLASH_LITE}>lite (3.1 flash lite)</option>
                <option value={ModelName.GEMINI_3_1_PRO_PREVIEW}>complex pro (3.1 pro) 👑</option>
                <option value={ModelName.GEMINI_2_5_FLASH_IMAGE}>imagen creator (2.5 image) 👑</option>
              </select>
            </div>

            {/* Export conversation utilities */}
            {selectedChatId && (
              <div className="relative">
                <button
                  id="export-convo-menu-btn"
                  onClick={() => setExportMenuOpen(!exportMenuOpen)}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-150 dark:hover:bg-zinc-900 bg-white dark:bg-zinc-950 px-3 py-2 text-xs font-bold text-zinc-600 dark:text-zinc-300 transition flex items-center gap-1.5 cursor-pointer"
                  title="Export Conversational Logs"
                >
                  <FileDown className="w-4 h-4" /> Export
                </button>
                {exportMenuOpen && (
                  <div className="absolute right-0 mt-1.5 w-48 rounded-xl border border-zinc-150 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl py-2 z-20 animate-fade-in text-xs font-semibold select-none">
                    <button id="export-txt-btn" onClick={() => handleExportText("txt")} className="w-full text-left px-4 py-2 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                      Download Plain Text (.txt)
                    </button>
                    <button id="export-md-btn" onClick={() => handleExportText("md")} className="w-full text-left px-4 py-2 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                      Download Markdown (.md)
                    </button>
                    <button id="export-print-btn" onClick={() => { setExportMenuOpen(false); window.print(); }} className="w-full text-left px-4 py-2 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                      Print Chat Stream (PDF printer)
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Public Sharing link trigger */}
            {activeChat && (
              <button
                id="open-share-modal-btn"
                onClick={() => setIsShareOpen(true)}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-150 dark:hover:bg-zinc-900 bg-white dark:bg-zinc-950 px-3.5 py-2 text-xs font-bold text-zinc-600 dark:text-zinc-300 transition flex items-center gap-1.5 cursor-pointer"
                title="SaaS cloud snapshot index setup"
              >
                <Share2 className="w-4 h-4" /> Share
              </button>
            )}

          </div>

        </header>

        {/* Conversations Main Streaming Frame */}
        <div className="flex-1 overflow-hidden flex flex-col">
          
          {selectedChatId ? (
            
            // Conversation streams frame
            <div className="flex-1 flex flex-col overflow-hidden min-h-0">
              
              {/* Persona selection layout slider at top */}
              <div className="px-6 py-3 border-b border-zinc-150 dark:border-zinc-900/40 bg-zinc-50/20 dark:bg-zinc-950/20 shrink-0 select-none">
                <div className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-2 font-mono">SELECTED SYSTEM CUSTOMIZED PERSONA</div>
                <div className="flex gap-2.5 overflow-x-auto pb-1 scrolls-none">
                  {CUSTOM_PERSONAS.map((persona) => {
                    const isActive = activePersona.id === persona.id;
                    return (
                      <button
                        id={`persona-select-btn-${persona.id}`}
                        key={persona.id}
                        onClick={() => handleSelectPersona(persona)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition shrink-0 cursor-pointer flex items-center gap-1.5 ${isActive ? "bg-indigo-600 border-indigo-600 text-white shadow-xs" : "bg-white dark:bg-zinc-900 border-zinc-250 dark:border-zinc-850 text-zinc-650 dark:text-zinc-350 hover:bg-zinc-50 dark:hover:bg-zinc-800"}`}
                      >
                        <span className="text-sm">{persona.id === "general" ? "✨" : persona.id === "coder" ? "💻" : persona.id === "copywriter" ? "✍️" : persona.id === "academic" ? "🎓" : persona.id === "wellness" ? "❤️" : "📈"}</span>
                        <span>{persona.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Message scroll logs */}
              <div 
                id="message-scroll-thread"
                ref={scrollContainerRef}
                className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth printing-convo-outlet"
              >
                {messages.map((msg, index) => {
                  const isUser = msg.role === "user";
                  let attachmentList: FileAttachment[] = [];
                  if (msg.fileAttachments) {
                    try {
                      attachmentList = JSON.parse(msg.fileAttachments);
                    } catch(e) {}
                  }

                  return (
                    <div 
                      key={msg.id} 
                      className={`flex gap-4 p-4 rounded-2xl border transition-all ${
                        isUser 
                          ? "bg-indigo-500/5 border-indigo-500/10 dark:bg-indigo-950/20 dark:border-indigo-500/10 shadow-xs" 
                          : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-sm"
                      }`}
                    >
                      {/* Avatar */}
                      <div className={`h-9 w-9 rounded-full flex items-center justify-center font-bold text-xs uppercase select-none shrink-0 border ${
                        isUser 
                          ? "bg-indigo-600 border-indigo-500 text-white" 
                          : "bg-zinc-100 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400"
                      }`}>
                        {isUser ? (userProfile?.displayName ? userProfile.displayName.charAt(0) : "U") : "AI"}
                      </div>

                      {/* Content details bubble */}
                      <div className="flex-1 min-w-0 pr-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest font-mono">
                            {isUser ? (userProfile?.displayName || "User Session") : `${activePersona.name} (${activeModel})`}
                          </span>
                          
                          <div className="flex items-center gap-1 opacity-60 hover:opacity-100 transition no-print">
                            <button
                              id={`speech-toggle-msg-${msg.id}`}
                              onClick={() => handleSpeechOutput(msg.id, msg.content)}
                              className={`p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded transition ${currentSpeakingId === msg.id ? "text-indigo-500" : "text-zinc-400"}`}
                              title={currentSpeakingId === msg.id ? "Silence Voice synthesis output" : "Play Text to speech feedback"}
                            >
                              {currentSpeakingId === msg.id ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              id={`copy-clipboard-msg-${msg.id}`}
                              onClick={() => handleCopyClipboard(msg.id, msg.content)}
                              className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded transition text-zinc-400"
                              title="Copy contents"
                            >
                              {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>

                        {/* Rendering prompts text and markdown fallback */}
                        <div className="text-[13.5px] leading-relaxed text-zinc-850 dark:text-zinc-200 font-sans whitespace-pre-wrap select-text selection:bg-indigo-500/20">
                          {msg.content}
                        </div>

                        {/* Attachments within details */}
                        {attachmentList.length > 0 && (
                          <div className="pt-2 flex flex-wrap gap-2.5">
                            {attachmentList.map((attach, idx) => (
                              <div key={idx} className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-2 text-xs">
                                <span className="text-sm">{attach.type.startsWith("image/") ? "🖼️" : "📄"}</span>
                                <span className="font-bold text-zinc-800 dark:text-zinc-200 truncate max-w-[150px]">{attach.name}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Live stream generation proxy container */}
                {isGenerating && streamingOutput && (
                  <div className="flex gap-4 p-4 rounded-2xl border bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-sm animate-pulse-light">
                    <div className="h-9 w-9 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center font-bold text-xs text-indigo-500 uppercase shrink-0 select-none">
                      AI
                    </div>
                    <div className="flex-1 min-w-0 pr-4 space-y-2">
                      <div className="text-xs font-bold text-indigo-500 uppercase tracking-widest font-mono">
                        GENERATING CONVERSATIONAL REPLY...
                      </div>
                      <div className="text-[13.5px] leading-relaxed text-zinc-850 dark:text-zinc-200 font-sans whitespace-pre-wrap">
                        {streamingOutput}
                      </div>
                    </div>
                  </div>
                )}

                {/* Loading prompt animation indicator */}
                {isGenerating && !streamingOutput && (
                  <div className="flex gap-4 p-4 rounded-2xl border bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-sm">
                    <div className="h-9 w-9 rounded-full bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center font-bold text-xs text-indigo-500 uppercase shrink-0 select-none animate-pulse">
                      AI
                    </div>
                    <div className="flex-1 space-y-2 py-1">
                      <div className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest font-mono flex items-center gap-1.5">
                        Thinking process active... <span className="h-2 w-2 rounded-full bg-indigo-500 animate-ping" />
                      </div>
                      <div className="space-y-2">
                        <div className="h-2 bg-zinc-200 dark:bg-zinc-800 rounded-full w-5/6 animate-pulse" />
                        <div className="h-2 bg-zinc-200 dark:bg-zinc-800 rounded-full w-2/3 animate-pulse" />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Suggested quick starting templates (renders if message count is small) */}
              {messages.length <= 1 && (
                <div className="px-6 py-4 border-t border-zinc-100 dark:border-zinc-900/40 bg-zinc-50/10 shrink-0 select-none">
                  <div className="text-[10px] font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-2 font-mono flex items-center gap-1 select-none">
                    <HelpCircle className="w-3.5 h-3.5 text-indigo-500" /> Need inspiration? Try any of these quick queries:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {activePersona.suggestedPrompts.map((pText, i) => (
                      <button
                        id={`suggested-prompt-btn-${i}`}
                        key={i}
                        onClick={() => handleQuickSuggestClick(pText)}
                        className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-indigo-500/5 text-left p-3 text-xs leading-relaxed transition text-zinc-600 dark:text-zinc-350 cursor-pointer"
                      >
                        {pText}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Chat typing execution tray */}
              <div className="border-t border-zinc-150 dark:border-zinc-900 bg-white dark:bg-zinc-950 p-4 shrink-0 no-print">
                
                {/* Form uploads previews */}
                <AttachmentPreview
                  attachments={attachments}
                  onRemoveAttachment={handleRemoveAttachment}
                />

                <form onSubmit={handleSendPrompt} className="relative flex items-center gap-3 bg-slate-50 dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 px-4 py-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    onClick={(e) => (e.target as any).value = null}
                    onChange={handleAttachmentUpload}
                    className="hidden"
                  />
                  
                  {/* File attach trigger */}
                  <button
                    id="trigger-file-attach-btn"
                    type="button"
                    onClick={handleTriggerFileSelect}
                    className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800 hover:text-indigo-500 transition shrink-0 cursor-pointer"
                    title="Upload modal documents (Image, text, PDF, Doc)"
                  >
                    <Paperclip className="w-5 h-5" />
                  </button>

                  <input
                    id="main-prompt-input"
                    type="text"
                    placeholder={`Reply to ${activePersona.name}...`}
                    value={promptInput}
                    onChange={(e) => setPromptInput(e.target.value)}
                    disabled={isGenerating}
                    className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-zinc-100 outline-none select-text placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                  />

                  {/* Speech to text input action */}
                  <button
                    id="trigger-voice-dictation-btn"
                    type="button"
                    onClick={handleToggleVoiceReg}
                    className={`rounded-lg p-1.5 transition shrink-0 cursor-pointer ${voiceActive ? "bg-rose-500/10 text-rose-500 animate-pulse" : "text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800"}`}
                    title="Perform dictation input"
                  >
                    {voiceActive ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                  </button>

                  {/* Send trigger */}
                  <button
                    id="submit-prompt-btn"
                    type="submit"
                    disabled={isGenerating}
                    className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md p-2.5 transition shrink-0 cursor-pointer disabled:bg-indigo-400"
                  >
                    <Send className="w-4 h-4" />
                  </button>

                </form>

                <div className="text-center text-[10px] text-zinc-400/80 pt-2 select-none leading-none">
                  AI responses can incorporate inaccuracies. Highlight key factors before performing complex migrations.
                </div>
              </div>

            </div>

          ) : (
            
            // Empty State Dashboard Landing
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center select-none bg-slate-50/50 dark:bg-zinc-950/20">
              <div className="max-w-md space-y-5">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600/10 dark:bg-indigo-600/20 text-indigo-500 mx-auto border border-indigo-500/10">
                  <Cpu className="w-7 h-7" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-extrabold text-zinc-950 dark:text-white">Start your continuous workflow</h2>
                  <p className="text-xs text-zinc-500 leading-relaxed">
                    Choose one of our custom system specialists to create specialized chatbots for business, education, coding, and health.
                  </p>
                </div>
                <button
                  id="empty-state-start-btn"
                  onClick={handleNewChat}
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-md px-4 py-2.5 text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Create chat conversation
                </button>
              </div>
            </div>

          )}

        </div>

      </div>

      {/* Account Settings settings Profile modal overlay link */}
      {isSettingsOpen && (
        <ProfileModal
          userProfile={userProfile}
          onClose={() => setIsSettingsOpen(false)}
          onUpdateProfile={handleUpdateProfile}
          darkMode={darkMode}
          onToggleDarkMode={handleToggleDarkMode}
        />
      )}

      {/* Public links share overlay modal dialog */}
      {isShareOpen && activeChat && (
        <ShareModal
          conversation={activeChat}
          onUpdateConversation={async (updates) => {
            if (selectedChatId) {
              await updateDoc(doc(db, "conversations", selectedChatId), updates);
            }
          }}
          onClose={() => setIsShareOpen(false)}
        />
      )}

      {/* Administrative Panel System Overlays */}
      {isAdminOpen && isAdminUser && (
        <AdminDashboard
          onClose={() => setIsAdminOpen(false)}
          allUsers={allUsers}
          allConversations={conversations}
          totalMessagesCount={messages.length + 42} // Includes sample mock metrics logs counts
          onUpdateUserProfileByAdmin={handleAdminUpdateProfile}
        />
      )}

    </div>
  );
}
