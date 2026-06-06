import React, { useState } from "react";
import { X, Crown, Key, User, Settings, Check, CreditCard } from "lucide-react";
import { UserProfile } from "../types";

interface ProfileModalProps {
  userProfile: UserProfile | null;
  onClose: () => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export default function ProfileModal({
  userProfile,
  onClose,
  onUpdateProfile,
  darkMode,
  onToggleDarkMode,
}: ProfileModalProps) {
  const [displayName, setDisplayName] = useState(userProfile?.displayName || "");
  const [photoURL, setPhotoURL] = useState(userProfile?.photoURL || "");
  const [userApiKey, setUserApiKey] = useState(userProfile?.userApiKey || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSaveSuccess(false);
    try {
      await onUpdateProfile({
        displayName: displayName || null,
        photoURL: photoURL || null,
        userApiKey: userApiKey || "",
        updatedAt: new Date().toISOString(),
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error("Save profile updates error:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSimulatePayment = async (plan: "premium") => {
    setIsUpgrading(true);
    // Simulate API stripe gateway verification delay
    await new Promise((resolve) => setTimeout(resolve, 1500));
    try {
      await onUpdateProfile({
        isPremium: true,
        updatedAt: new Date().toISOString(),
      });
      alert("🎉 Premium unlocked! Unlimited chats and advanced model privileges are now activated on your account.");
    } catch (err) {
      console.error("Premium allocation error:", err);
    } finally {
      setIsUpgrading(false);
    }
  };

  const handleDowngrade = async () => {
    if (confirm("Are you sure you want to cancel your Premium benefits?")) {
      await onUpdateProfile({
        isPremium: false,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl transition-colors">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 p-5">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-500 animate-spin-hover" />
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 font-sans tracking-tight">Account Settings</h2>
          </div>
          <button 
            id="close-profile-modal"
            onClick={onClose} 
            className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* content */}
        <div className="max-h-[75vh] overflow-y-auto p-6 space-y-8">
          
          {/* Section 1: Basic Profile */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 flex items-center gap-1.5 border-b border-zinc-100 dark:border-zinc-800/60 pb-1.5">
              <User className="w-4 h-4" /> Personal Information
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Email (Immutable)</label>
                <input
                  type="email"
                  disabled
                  value={userProfile?.email || ""}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-500 cursor-not-allowed outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Display Name</label>
                <input
                  id="profile-displayName-input"
                  type="text"
                  placeholder="Your Name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 transition-colors"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Profile Photo URL</label>
                <input
                  id="profile-photoURL-input"
                  type="text"
                  placeholder="https://images.unsplash.com/photo-..."
                  value={photoURL}
                  onChange={(e) => setPhotoURL(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 transition-colors"
                />
              </div>
            </div>

            {/* Section 2: Custom API Key */}
            <div className="pt-4 space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 flex items-center gap-1.5 border-b border-zinc-100 dark:border-zinc-800/60 pb-1.5">
                <Key className="w-4 h-4" /> Personal API Key (Optional)
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Provide your custom **Gemini API Key** to lift any workspace proxy limits. Key is saved securely within your password-locked profile document.
              </p>
              <div className="relative">
                <input
                  id="profile-apiKey-input"
                  type="password"
                  placeholder="AIzaSy..."
                  value={userApiKey}
                  onChange={(e) => setUserApiKey(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 transition-colors placeholder:text-zinc-300 dark:placeholder:text-zinc-700"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Dark Mode</span>
                <button
                  id="toggle-dark-mode-btn"
                  type="button"
                  onClick={onToggleDarkMode}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${darkMode ? "bg-indigo-600" : "bg-zinc-200"}`}
                >
                  <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${darkMode ? "translate-x-5" : "translate-x-0"}`} />
                </button>
              </div>

              <div className="flex items-center gap-3">
                {saveSuccess && (
                  <span className="text-xs font-semibold text-emerald-500 flex items-center gap-1 animate-fade-in">
                    <Check className="w-4.5 h-4.5" /> Saved successfully
                  </span>
                )}
                <button
                  id="save-profile-btn"
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-lg bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-sm font-medium text-white shadow-md disabled:bg-indigo-400 transition"
                >
                  {isSubmitting ? "Saving..." : "Save Settings"}
                </button>
              </div>
            </div>
          </form>

          {/* Section 3: Subscription & Billing System */}
          <div className="pt-2 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 flex items-center gap-1.5 border-b border-zinc-100 dark:border-zinc-800/60 pb-1.5">
              <div className="flex items-center justify-center rounded bg-amber-500/10 dark:bg-amber-500/20 text-amber-500 p-0.5">
                <Crown className="w-4 h-4 text-amber-500" />
              </div> 
              Billing & Premium Tiers
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Free Plan Card */}
              <div className={`rounded-xl border p-4 flex flex-col justify-between ${!userProfile?.isPremium ? "border-indigo-500 bg-indigo-500/5 dark:bg-indigo-500/10" : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950"}`}>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">Starter (Free Tier)</h4>
                    {!userProfile?.isPremium && (
                      <span className="text-[10px] bg-indigo-500/10 text-indigo-500 px-2 py-0.5 rounded font-medium">Active Plan</span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">Perfect to evaluate our conversational engine and simple tools.</p>
                  <ul className="text-xs space-y-1 text-zinc-600 dark:text-zinc-400 list-disc list-inside">
                    <li>Limited messages daily</li>
                    <li>Access standard Gemini Flash</li>
                    <li>Basic text attachments</li>
                  </ul>
                </div>
                <div className="mt-4 pt-2">
                  <span className="text-xl font-bold text-zinc-900 dark:text-zinc-100">$0</span>
                  <span className="text-xs text-zinc-500"> / forever</span>
                </div>
              </div>

              {/* Pro Plan Card */}
              <div className={`rounded-xl border p-4 flex flex-col justify-between ${userProfile?.isPremium ? "border-amber-500 bg-amber-500/5 dark:bg-amber-500/10" : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950"}`}>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1">
                      <h4 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm">Professional Tier</h4>
                      <Crown className="w-3.5 h-3.5 text-amber-500" />
                    </div>
                    {userProfile?.isPremium && (
                      <span className="text-[10px] bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded font-medium">Active Plan</span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">Unlimited powerhouse logic, code assistance & image rendering.</p>
                  <ul className="text-xs space-y-1 text-zinc-600 dark:text-zinc-400 list-disc list-inside">
                    <li>Unlimited prompt responses</li>
                    <li>Access high-quality Gemini Pro</li>
                    <li>Analyze PDF, Docs, Images, Audio</li>
                    <li>Custom AI system personas</li>
                  </ul>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <div>
                    <span className="text-xl font-bold text-zinc-900 dark:text-zinc-100">$19</span>
                    <span className="text-xs text-zinc-500"> / month</span>
                  </div>
                  {userProfile?.isPremium ? (
                    <button
                      id="cancel-subscription-btn"
                      onClick={handleDowngrade}
                      className="rounded bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 transition"
                    >
                      Cancel Membership
                    </button>
                  ) : (
                    <button
                      id="simulate-upgrade-btn"
                      disabled={isUpgrading}
                      onClick={() => handleSimulatePayment("premium")}
                      className="rounded bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 px-3 py-1.5 text-xs font-semibold text-white shadow-md flex items-center gap-1.5 transition animate-pulse-hover"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      {isUpgrading ? "Checking out..." : "Upgrade to Pro"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
