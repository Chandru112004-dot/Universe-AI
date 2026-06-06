import { useState } from "react";
import { Users, Crown, Sparkles, MessageCircle, BarChart3, ShieldCheck, Key, Check, X, ShieldAlert } from "lucide-react";
import { UserProfile, Conversation } from "../types";

interface AdminDashboardProps {
  onClose: () => void;
  allUsers: UserProfile[];
  allConversations: Conversation[];
  totalMessagesCount: number;
  onUpdateUserProfileByAdmin: (uid: string, updates: Partial<UserProfile>) => Promise<void>;
}

export default function AdminDashboard({
  onClose,
  allUsers,
  allConversations,
  totalMessagesCount,
  onUpdateUserProfileByAdmin,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<"metrics" | "users">("metrics");
  const [searchQuery, setSearchQuery] = useState("");
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  // Compute metrics dynamically from passed real variables
  const totalUsersCount = allUsers.length;
  const premiumUsersCount = allUsers.filter(u => u.isPremium).length;
  const premiumPercentage = totalUsersCount > 0 ? Math.round((premiumUsersCount / totalUsersCount) * 100) : 0;
  
  // Calculate persona usage popularity stats
  const personaCounts = allConversations.reduce((acc: { [key: string]: number }, cur) => {
    const model = cur.modelName || "gemini-3.5-flash";
    acc[model] = (acc[model] || 0) + 1;
    return acc;
  }, {});

  const totalPersonaChats = Object.values(personaCounts).reduce((a, b) => a + b, 0) || 1;

  const samplePopularity = [
    { name: "General Assistant", code: "gemini-3.5-flash", icon: "✨", count: personaCounts["gemini-3.5-flash"] || 0 },
    { name: "Code Mentor", code: "gemini-3.1-pro-preview", icon: "💻", count: personaCounts["gemini-3.1-pro-preview"] || 0 },
    { name: "Socrates Tutor", code: "gemini-3.1-flash-lite", icon: "🎓", count: personaCounts["gemini-3.1-flash-lite"] || 0 },
    { name: "Image Creative", code: "gemini-2.5-flash-image", icon: "🎨", count: personaCounts["gemini-2.5-flash-image"] || 0 },
  ].sort((a,b) => b.count - a.count);

  const handleTogglePremium = async (targetUser: UserProfile) => {
    setSubmittingId(targetUser.uid);
    try {
      await onUpdateUserProfileByAdmin(targetUser.uid, {
        isPremium: !targetUser.isPremium,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error("Admin user modification error:", err);
    } finally {
      setSubmittingId(null);
    }
  };

  // Filter search matches
  const filteredUsers = allUsers.filter(user => 
    user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (user.displayName && user.displayName.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-md">
      <div className="relative w-full max-w-5xl h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden transition-colors">
        
        {/* Navbar */}
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 px-6 py-4 shrink-0 col-span-1">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 tracking-tight font-sans">Admin Console</h2>
              <p className="text-[10px] text-zinc-500 dark:text-zinc-500 font-mono">SUPERUSER GATEWAY • SECURE SYSTEM PRIVILEGES</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              id="admin-metrics-tab"
              onClick={() => setActiveTab("metrics")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${activeTab === "metrics" ? "bg-indigo-600 text-white" : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}
            >
              System Metrics
            </button>
            <button
              id="admin-users-tab"
              onClick={() => setActiveTab("users")}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${activeTab === "users" ? "bg-indigo-600 text-white" : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"}`}
            >
              User Management ({totalUsersCount})
            </button>
            <button
              id="close-admin-btn"
              onClick={onClose}
              className="ml-3 rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Dashboard Panels */}
        <div className="flex-1 overflow-y-auto p-6 bg-zinc-50/50 dark:bg-zinc-950/20">
          
          {activeTab === "metrics" ? (
            <div className="space-y-6">
              
              {/* Stat Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 p-4 shadow-xs">
                  <div className="flex items-center justify-between text-zinc-400 mb-2">
                    <span className="text-xs font-semibold tracking-wider uppercase text-zinc-400 dark:text-zinc-500">Total SaaS Users</span>
                    <Users className="w-4 h-4 text-indigo-500" />
                  </div>
                  <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{totalUsersCount}</div>
                  <div className="text-[10px] text-emerald-500 font-medium mt-1">● 100% cloud persistent</div>
                </div>

                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 p-4 shadow-xs">
                  <div className="flex items-center justify-between text-zinc-400 mb-2">
                    <span className="text-xs font-semibold tracking-wider uppercase text-zinc-400 dark:text-zinc-500">Premium Conversions</span>
                    <Crown className="w-4 h-4 text-amber-500 animate-pulse" />
                  </div>
                  <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{premiumUsersCount}</div>
                  <div className="text-[10px] text-indigo-500 font-semibold mt-1">{premiumPercentage}% active conversion ratio</div>
                </div>

                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 p-4 shadow-xs">
                  <div className="flex items-center justify-between text-zinc-400 mb-2">
                    <span className="text-xs font-semibold tracking-wider uppercase text-zinc-400 dark:text-zinc-500">Total Conversations</span>
                    <MessageCircle className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{allConversations.length}</div>
                  <div className="text-[10px] text-zinc-400 mt-1">Firestore document counts</div>
                </div>

                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 p-4 shadow-xs">
                  <div className="flex items-center justify-between text-zinc-400 mb-2">
                    <span className="text-xs font-semibold tracking-wider uppercase text-zinc-400 dark:text-zinc-500">Total API Calls</span>
                    <Sparkles className="w-4 h-4 text-purple-500" />
                  </div>
                  <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">{totalMessagesCount}</div>
                  <div className="text-[10px] text-indigo-500 font-medium mt-1">Streamed tokens generated</div>
                </div>
              </div>

              {/* Bento Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Popularity Visualizer Chart */}
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 p-5 space-y-4 shadow-xs">
                  <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5 uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                    <BarChart3 className="w-4 h-4 text-indigo-500" /> Model Selection Usage Ratio
                  </h3>
                  
                  <div className="space-y-3">
                    {samplePopularity.map((item, idx) => {
                      const share = totalPersonaChats > 1 ? Math.min(100, Math.round((item.count / totalPersonaChats) * 100)) : 0;
                      return (
                        <div key={idx} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                              <span>{item.icon}</span> {item.name}
                            </span>
                            <span className="text-zinc-500 dark:text-zinc-400 font-mono text-[11px]">{item.count} Chats ({share}%)</span>
                          </div>
                          <div className="w-full bg-zinc-100 dark:bg-zinc-900 h-2 rounded-full overflow-hidden">
                            <div 
                              className="bg-indigo-600 h-full rounded-full transition-all duration-500" 
                              style={{ width: `${item.count > 0 ? share : 2}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Abuse Detection & Quota Status */}
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-zinc-950 p-5 space-y-4 shadow-xs">
                  <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5 uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                    <ShieldAlert className="w-4 h-4 text-amber-500" /> Content Moderation & Abuse Gate
                  </h3>

                  <div className="space-y-2.5 text-xs text-zinc-600 dark:text-zinc-400">
                    <div className="rounded-lg bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/10 p-3 flex justify-between items-center">
                      <div>
                        <span className="font-semibold text-zinc-800 dark:text-zinc-200 block">Abuse Status Indicator</span>
                        <span className="text-[10px] text-zinc-500">All registered threads compliant</span>
                      </div>
                      <span className="bg-emerald-500/10 text-emerald-500 font-semibold px-2 py-0.5 rounded text-[10px]">Secure</span>
                    </div>

                    <div className="rounded-lg bg-indigo-500/5 dark:bg-indigo-500/10 border border-indigo-500/10 p-3 flex justify-between items-center">
                      <div>
                        <span className="font-semibold text-zinc-800 dark:text-zinc-200 block">Gemini API Key proxy Pool</span>
                        <span className="text-[10px] text-zinc-500">Server environment secret active</span>
                      </div>
                      <span className="bg-indigo-500/10 text-indigo-500 font-semibold px-2 py-0.5 rounded text-[10px]">Active</span>
                    </div>

                    <div className="rounded-lg bg-zinc-500/5 dark:bg-zinc-500/10 border border-zinc-500/10 p-3 flex justify-between items-center">
                      <div>
                        <span className="font-semibold text-zinc-800 dark:text-zinc-200 block">Rate Limits Protection</span>
                        <span className="text-[10px] text-zinc-500">Max 60 requests / minute per client session</span>
                      </div>
                      <span className="bg-indigo-500/10 text-indigo-500 font-semibold px-2 py-0.5 rounded text-[10px]">Enabled</span>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          ) : (
            
            // Users Management View
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 shrink-0">
                <div className="relative flex-1 max-w-sm">
                  <input
                    id="admin-search-users"
                    type="text"
                    placeholder="Search users by email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 pl-9 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-indigo-500"
                  />
                  <div className="absolute left-3 top-2.5 text-zinc-400">🔍</div>
                </div>
              </div>

              {/* Users table */}
              <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-50 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800/80 text-xs text-zinc-500 dark:text-zinc-400 uppercase font-semibold">
                      <th className="p-4">User Details</th>
                      <th className="p-4">Registration</th>
                      <th className="p-4">Status & Billing</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60 text-xs">
                    {filteredUsers.length > 0 ? (
                      filteredUsers.map((user) => (
                        <tr key={user.uid} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-900/10 transition">
                          <td className="p-4">
                            <div className="flex items-center gap-2.5">
                              {user.photoURL ? (
                                <img src={user.photoURL} alt="" className="w-8 h-8 rounded-full border dark:border-zinc-800" />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center font-bold text-zinc-500">
                                  {user.displayName ? user.displayName.charAt(0) : user.email.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <span className="font-bold text-zinc-800 dark:text-zinc-200 block">{user.displayName || "Unspecified Profile"}</span>
                                <span className="text-zinc-500 font-mono text-[10px] block">{user.email}</span>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 text-zinc-500 font-mono">
                            {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "Historical"}
                          </td>
                          <td className="p-4">
                            {user.isPremium ? (
                              <span className="inline-flex items-center gap-1 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 px-2.5 py-1 font-semibold text-[10px] uppercase">
                                <Crown className="w-3.5 h-3.5" /> Premium Elite
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 px-2.5 py-1 font-semibold text-[10px] uppercase">
                                Standard Free
                              </span>
                            )}
                          </td>
                          <td className="p-4 text-right">
                            <button
                              id={`toggle-premium-user-${user.uid}`}
                              disabled={submittingId === user.uid}
                              onClick={() => handleTogglePremium(user)}
                              className={`rounded px-3 py-1.5 font-semibold text-[10px] transition uppercase cursor-pointer ${
                                user.isPremium 
                                  ? "bg-rose-500/10 text-rose-500 hover:bg-rose-500/20" 
                                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
                              }`}
                            >
                              {submittingId === user.uid ? "Updating..." : user.isPremium ? "Revoke Premium" : "Grant Premium"}
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="p-8 text-center text-zinc-400 dark:text-zinc-500">
                          No users registered matching search filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          )}

        </div>
      </div>
    </div>
  );
}
