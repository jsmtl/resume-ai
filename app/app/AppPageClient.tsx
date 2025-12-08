"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { signOut, useSession } from "next-auth/react";

interface BillingStatus {
  isUnlimited: boolean;
  unlockedResumeHashes: string[];
}

const DAILY_FREE_LIMIT = 5;
const CLEAN_DOWNLOAD_LIMIT = 5;
const USAGE_STORAGE_KEY = "resume_ai_daily_usage";
const CLEAN_MONTH_KEY = "resumesignal_cleanMonth";
const CLEAN_COUNT_KEY = "resumesignal_cleanCount";
type ResumeUser = {
  name: string;
  email: string;
};
const USER_STORAGE_KEY = "resume_ai_user";
const PRO_STORAGE_KEY = "resume_ai_pro_status";

type AppPageClientProps = {
  userEmail: string;
};

function getResumeIdFromText(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const prefix = trimmed.slice(0, 200);
  if (typeof window === "undefined") return null;
  try {
    return "resume-" + btoa(unescape(encodeURIComponent(prefix)));
  } catch (err) {
    console.error("Failed to encode resume ID", err);
    return null;
  }
}

type OptimizeResult = {
  headline: string;
  summary: string;
  bullets: string[];
};

type OptimizationVersion = {
  id: string;
  createdAt: string;
  resumeText: string;
  jobDescription: string;
  headline: string;
  summary: string;
  bullets: string[];
  atsScore: number | null;
  matchedKeywords: string[];
  missingKeywords: string[];
  notes: string;
};

type UpgradeModalProps = {
  open: boolean;
  onClose: () => void;
  onUpgrade: () => void;
};

function UpgradeToProModal({ open, onClose, onUpgrade }: UpgradeModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Unlimited Plan
            </p>
            <h2 className="mt-1 text-lg font-semibold text-slate-900">
              Upgrade to Unlimited Plan for unlimited AI Runs
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600"
          >
            ✕
          </button>
        </div>
        <p className="text-sm text-slate-600">
          You’ve used your 5 free AI Runs today on the Free Plan.
        </p>
        <p className="text-sm text-slate-600">
          Upgrade to the Unlimited Plan to run unlimited AI Runs across all resumes while your subscription is active.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={onUpgrade}
            className="flex-1 inline-flex justify-center rounded-full bg-[#0D9488] text-white px-4 py-2 text-sm font-semibold hover:bg-[#0b8077]"
          >
            Upgrade to Unlimited Plan – $4.99/month
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 inline-flex justify-center rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-500"
          >
            Stay on Free Plan
          </button>
        </div>
      </div>
    </div>
  );
}

type CleanUnlockModalProps = {
  open: boolean;
  onClose: () => void;
  onUnlockClean: () => void;
  onUpgradeToUnlimited: () => void;
  isUnlimited?: boolean;
  isResumeUnlocked?: boolean;
};

function CleanUnlockModal({
  open,
  onClose,
  onUnlockClean,
  onUpgradeToUnlimited,
  isUnlimited = false,
  isResumeUnlocked = false,
}: CleanUnlockModalProps) {
  if (!open || isUnlimited) return null;

  const showCleanUnlockOption = !isResumeUnlocked;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            WATERMARK-FREE DOWNLOADS LIMIT REACHED
          </p>
          <h2 className="mt-2 text-lg font-semibold text-slate-900">
            Keep your resume watermark-free without commitment
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            You’ve used your 5 free watermark-free downloads this month on the Free Plan.
          </p>
          <p className="text-sm text-slate-600">
            Choose how you’d like to continue:
          </p>
        </div>
        {isResumeUnlocked && (
          <p className="text-sm text-emerald-600">
            ✅ This resume is already Clean-Unlocked. You can download without watermarks.
          </p>
        )}
        <div className="space-y-2 text-sm text-slate-700">
          <p>
            <span className="font-semibold">Clean Unlock – $5 one-time:</span> Unlock unlimited watermark-free PDF & Word downloads for this resume only.
          </p>
          <p>
            <span className="font-semibold">Unlimited Plan – $4.99/month:</span> Unlimited AI Runs + watermark-free downloads across all resumes while active.
          </p>
        </div>
        <div className="space-y-2">
          {showCleanUnlockOption && (
            <button
              type="button"
              onClick={onUnlockClean}
              className="w-full rounded-full bg-[#0D9488] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b8077]"
            >
              Unlock this resume with Clean Unlock – $5
            </button>
          )}
          <button
            type="button"
            onClick={onUpgradeToUnlimited}
            className="w-full rounded-full border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:border-slate-500"
          >
            Upgrade to Unlimited Plan – $4.99/month
          </button>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="w-full text-center text-xs text-slate-500 hover:text-slate-700"
        >
          Keep Free Plan for now
        </button>
      </div>
    </div>
  );
}

export default function AppPageClient({ userEmail }: AppPageClientProps) {
  const { data: session } = useSession();
  const fallbackEmail = userEmail ?? "";
  const isDev = process.env.NODE_ENV === "development";
  const signedInEmail = session?.user?.email ?? fallbackEmail;
  const displayName =
    session?.user?.name ??
    (signedInEmail ? signedInEmail.split("@")[0] : null) ??
    "ResumeSignal user";
  const [resumeText, setResumeText] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isJobUploading, setIsJobUploading] = useState(false);
  const [jobUploadError, setJobUploadError] = useState<string | null>(null);
  const [uploadedJobFileName, setUploadedJobFileName] =
    useState<string | null>(null);
  const [templateId, setTemplateId] = useState<"classic" | "modern">("classic");
  const [currentResumeId, setCurrentResumeId] = useState<string | null>(null);

  const [jobText, setJobText] = useState("");
  const [optResult, setOptResult] = useState<OptimizeResult | null>(null);
  const [optError, setOptError] = useState<string | null>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);
  const [atsScore, setAtsScore] = useState<number | null>(null);
  const [matchedKeywords, setMatchedKeywords] = useState<string[]>([]);
  const [missingKeywords, setMissingKeywords] = useState<string[]>([]);
  const [atsNotes, setAtsNotes] = useState<string>("");
  const [versions, setVersions] = useState<OptimizationVersion[]>([]);
  const [usedToday, setUsedToday] = useState<number>(0);
  const [cleanDownloadsUsed, setCleanDownloadsUsed] = useState(0);
  const [resumeCleanUnlocked, setResumeCleanUnlocked] = useState(false);
  const [user, setUser] = useState<ResumeUser | null>(null);
  const [authName, setAuthName] = useState<string>("");
  const [authEmail, setAuthEmail] = useState<string>("");
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showDownloadLimitModal, setShowDownloadLimitModal] = useState(false);
  const [isCheckoutLoading, setIsCheckoutLoading] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [usageSummary, setUsageSummary] = useState<{
    downloadsThisMonth: number;
    freeLimit: number;
  } | null>(null);
  const [billingStatus, setBillingStatus] = useState<BillingStatus | null>(null);
  const [currentResumeHash, setCurrentResumeHash] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const jdFileInputRef = useRef<HTMLInputElement | null>(null);
  const checkoutStatusParam = searchParams?.get("checkout");
  const resumeHashFromUrl = searchParams?.get("resumeHash");
  const upgradeTypeParam = searchParams?.get("upgrade");
  const isCheckoutSuccess = checkoutStatusParam === "success";
  const fetchBillingStatus = useCallback(async () => {
    if (!session?.user) {
      setBillingStatus(null);
      return;
    }

    try {
      const res = await fetch("/api/billing/status");
      if (!res.ok) {
        throw new Error("Failed to fetch billing status");
      }
      const data = (await res.json()) as BillingStatus;
      setBillingStatus(data);
    } catch (err) {
      console.error("Error fetching billing status", err);
    }
  }, [session?.user]);
  useEffect(() => {
    if (!billingStatus) return;
    if (billingStatus.isUnlimited) {
      setIsPro(true);
    } else {
      setIsPro(false);
    }
  }, [billingStatus]);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 2500);
  };

  useEffect(() => {
    const id = getResumeIdFromText(resumeText);
    setCurrentResumeId(id);
  }, [resumeText]);

  useEffect(() => {
    if (isPro) {
      setUsedToday(0);
      return;
    }
    try {
      if (typeof window === "undefined") {
        setUsedToday(0);
        return;
      }

      const raw = window.localStorage.getItem(USAGE_STORAGE_KEY);
      const today = new Date().toISOString().slice(0, 10);

      if (!raw) {
        const payload = { date: today, count: 0 };
        window.localStorage.setItem(USAGE_STORAGE_KEY, JSON.stringify(payload));
        setUsedToday(0);
        return;
      }

      const parsed = JSON.parse(raw) as { date?: string; count?: number };

      if (parsed.date === today && typeof parsed.count === "number") {
        setUsedToday(parsed.count);
      } else {
        const payload = { date: today, count: 0 };
        window.localStorage.setItem(USAGE_STORAGE_KEY, JSON.stringify(payload));
        setUsedToday(0);
      }
    } catch (err) {
      console.error("Failed to read usage from localStorage", err);
      setUsedToday(0);
    }
  }, [isPro]);

  useEffect(() => {
    try {
      if (typeof window === "undefined") return;

      const raw = window.localStorage.getItem(USER_STORAGE_KEY);
      if (!raw) return;

      const parsed = JSON.parse(raw) as Partial<ResumeUser>;
      if (parsed && typeof parsed.name === "string" && typeof parsed.email === "string") {
        setUser({ name: parsed.name, email: parsed.email });
        setAuthName(parsed.name);
        setAuthEmail(parsed.email);
      }
    } catch (err) {
      console.error("Failed to read user from localStorage", err);
    }
  }, []);

  useEffect(() => {
    if (!session?.user?.email) return;
    const derivedName =
      session.user.name ??
      (session.user.email ? session.user.email.split("@")[0] : null) ??
      "ResumeSignal user";
    setUser({ name: derivedName, email: session.user.email });
    setAuthName(derivedName);
    setAuthEmail(session.user.email);
  }, [session]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const storedMonth = window.localStorage.getItem(CLEAN_MONTH_KEY);
    const storedCount = window.localStorage.getItem(CLEAN_COUNT_KEY);

    if (storedMonth === monthKey && storedCount) {
      setCleanDownloadsUsed(Number(storedCount));
    } else {
      window.localStorage.setItem(CLEAN_MONTH_KEY, monthKey);
      window.localStorage.setItem(CLEAN_COUNT_KEY, "0");
      setCleanDownloadsUsed(0);
    }

    if (currentResumeId) {
      const unlocked =
        window.localStorage.getItem(`resumesignal_cleanUnlocked_${currentResumeId}`) === "true";
      setResumeCleanUnlocked(unlocked);
    } else {
      setResumeCleanUnlocked(false);
    }
  }, [currentResumeId]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const cleanUrl = () => {
      try {
        window.history.replaceState(null, "", window.location.pathname);
      } catch (err) {
        console.error("Failed to clean URL after checkout", err);
      }
    };

    const checkoutStatus = checkoutStatusParam;
    const resumeHashParam = resumeHashFromUrl;
    const upgradeType = upgradeTypeParam;

    if (checkoutStatus === "success") {
      const targetHash = resumeHashParam ?? currentResumeHash;
      if (targetHash && typeof window !== "undefined") {
        const cacheKey = `resume-cache-${targetHash}`;
        try {
          const raw = window.localStorage.getItem(cacheKey);
          if (raw) {
            const parsed = JSON.parse(raw) as {
              resumeText?: string;
              jobText?: string;
              optResult?: OptimizeResult | null;
              atsScore?: number | null;
              matchedKeywords?: string[];
              missingKeywords?: string[];
              atsNotes?: string;
            };
            if (typeof parsed.resumeText === "string") {
              setResumeText(parsed.resumeText);
            }
            if (typeof parsed.jobText === "string") {
              setJobText(parsed.jobText);
            }
            if (parsed.optResult) {
              setOptResult(parsed.optResult);
            }
            if (typeof parsed.atsScore === "number") {
              setAtsScore(parsed.atsScore);
            }
            if (Array.isArray(parsed.matchedKeywords)) {
              setMatchedKeywords(parsed.matchedKeywords);
            }
            if (Array.isArray(parsed.missingKeywords)) {
              setMissingKeywords(parsed.missingKeywords);
            }
            if (typeof parsed.atsNotes === "string") {
              setAtsNotes(parsed.atsNotes);
            }
          }
          window.localStorage.removeItem(cacheKey);
        } catch (err) {
          console.warn("Failed to restore cached resume after checkout", err);
        }
      }

      if (isDev && resumeHashParam) {
        console.log(
          "DEV: Forcing currentResumeHash to Stripe resumeHash",
          resumeHashParam
        );
      }
      if (resumeHashParam) {
        setCurrentResumeHash(resumeHashParam);
      }

      fetchBillingStatus();
      setShowUpgradeModal(false);
      setShowDownloadLimitModal(false);

      if (upgradeType === "clean_unlock") {
        try {
          window.localStorage.setItem(CLEAN_COUNT_KEY, "0");
          if (currentResumeId) {
            window.localStorage.setItem(
              `resumesignal_cleanUnlocked_${currentResumeId}`,
              "true"
            );
          }
        } catch (err) {
          console.error("Failed to persist clean unlock status", err);
        }
        setResumeCleanUnlocked(true);
        setCleanDownloadsUsed(0);
        showToast("Clean exports unlocked for this resume.", "success");
      } else {
        setIsPro(true);
        setUsedToday(0);
        try {
          window.localStorage.setItem(PRO_STORAGE_KEY, "true");
          window.localStorage.removeItem(USAGE_STORAGE_KEY);
        } catch (err) {
          console.error("Failed to persist Pro status", err);
        }
        showToast(
          "Your Unlimited Plan upgrade is now active! Unlimited AI Runs unlocked.",
          "success"
        );
      }

      cleanUrl();
    } else if (checkoutStatus === "cancel") {
      cleanUrl();
      showToast("Checkout cancelled. You can upgrade anytime.", "error");
    } else {
      try {
        const stored = window.localStorage.getItem(PRO_STORAGE_KEY);
        if (stored === "true") {
          setIsPro(true);
        }
      } catch (err) {
        console.error("Failed to read Pro status from localStorage", err);
      }
    }
  }, [searchParams, currentResumeHash, currentResumeId, fetchBillingStatus]);
  const resetAtsData = () => {
    setAtsScore(null);
    setMatchedKeywords([]);
    setMissingKeywords([]);
    setAtsNotes("");
  };

useEffect(() => {
  async function fetchUsageSummary() {
    try {
      const res = await fetch("/api/usage-summary");
      if (!res.ok) return;
        const data = (await res.json()) as {
          downloadsThisMonth: number;
          freeLimit: number;
        };
        setUsageSummary(data);
      } catch {
        // ignore errors; fallback text will show
      }
    }
    fetchUsageSummary();
  }, []);

  useEffect(() => {
    fetchBillingStatus();
  }, [fetchBillingStatus]);

  const incrementUsage = () => {
    if (isPro) return;
    setUsedToday((prev) => {
      const next = prev + 1;
      try {
        if (typeof window !== "undefined") {
          const today = new Date().toISOString().slice(0, 10);
          const payload = { date: today, count: next };
          window.localStorage.setItem(USAGE_STORAGE_KEY, JSON.stringify(payload));
        }
      } catch (err) {
        console.error("Failed to write usage to localStorage", err);
      }
      return next;
    });
  };

  const incrementCleanDownloads = () => {
    if (typeof window === "undefined") return;
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const storedMonth = window.localStorage.getItem(CLEAN_MONTH_KEY);
    if (storedMonth !== monthKey) {
      window.localStorage.setItem(CLEAN_MONTH_KEY, monthKey);
      window.localStorage.setItem(CLEAN_COUNT_KEY, "0");
      setCleanDownloadsUsed(0);
    }
    const newCount = (storedMonth === monthKey ? cleanDownloadsUsed : 0) + 1;
    window.localStorage.setItem(CLEAN_MONTH_KEY, monthKey);
    window.localStorage.setItem(CLEAN_COUNT_KEY, String(newCount));
    setCleanDownloadsUsed(newCount);
  };

  const ensureCleanDownloadAllowed = () => {
    if (isPro || resumeCleanUnlocked || isUnlimitedUser || isCurrentResumeUnlocked) {
      return true;
    }
    if (cleanDownloadsUsed >= CLEAN_DOWNLOAD_LIMIT) {
      setShowDownloadLimitModal(true);
      return false;
    }
    return true;
  };

  const handleLoadVersion = (version: OptimizationVersion) => {
    setResumeText(version.resumeText);
    setJobText(version.jobDescription);
    setOptResult({
      headline: version.headline,
      summary: version.summary,
      bullets: version.bullets,
    });
    setAtsScore(version.atsScore);
    setMatchedKeywords(version.matchedKeywords);
    setMissingKeywords(version.missingKeywords);
    setAtsNotes(version.notes);
    showToast("Version loaded.", "success");
  };

  const handleSignIn = () => {
    const name = authName.trim();
    const email = authEmail.trim();

    if (!name || !email) {
      showToast("Please enter both name and email to sign in.", "error");
      return;
    }

    const newUser: ResumeUser = { name, email };

    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(newUser));
      }
    } catch (err) {
      console.error("Failed to save user to localStorage", err);
    }

    setUser(newUser);
    showToast("Signed in successfully.", "success");
  };

  const handleSignOut = () => {
    try {
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(USER_STORAGE_KEY);
        window.localStorage.removeItem(PRO_STORAGE_KEY);
      }
    } catch (err) {
      console.error("Failed to remove user from localStorage", err);
    }

    setUser(null);
    setAuthName("");
    setAuthEmail("");
    setIsPro(false);
    setUsedToday(0);
    showToast("Signed out.", "success");
  };

  const handleAuthSignOut = () => {
    handleSignOut();
    signOut({ callbackUrl: "/signin" });
  };

  const handleUpgradeCheckout = async () => {
    try {
      cacheResumeStateForCheckout();
      setIsCheckoutLoading(true);

      const res = await fetch("/api/create-checkout-session", {
        method: "POST",
      });

      if (!res.ok) {
        showToast("Failed to start checkout. Please try again.", "error");
        setIsCheckoutLoading(false);
        return;
      }

      const data = await res.json();
      if (data?.url) {
        window.location.href = data.url;
      } else {
        showToast("Checkout URL missing. Please try again.", "error");
        setIsCheckoutLoading(false);
      }
    } catch (err) {
      console.error("Checkout error:", err);
      showToast("Unexpected error starting checkout.", "error");
      setIsCheckoutLoading(false);
    }
  };

  const handleUpgradeToPro = async () => {
    setShowUpgradeModal(false);
    await handleUpgradeCheckout();
  };

  const handleCleanUnlockClick = async () => {
    const optimizedResumeText = buildOptimizedResumeText();
    if (!optimizedResumeText) {
      showToast("Please run an AI optimization before unlocking.", "error");
      return;
    }

    try {
      const resumeHash = await computeResumeHash(optimizedResumeText);
      cacheResumeStateForCheckout(resumeHash);
      const res = await fetch("/api/create-clean-unlock-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ resumeHash }),
      });

      if (!res.ok) {
        let message =
          "Something went wrong starting the Clean Unlock checkout. Please check your Stripe price and try again.";
        try {
          const data = await res.json();
          if (typeof data?.message === "string") {
            message = data.message;
          }
          console.error("[clean-unlock] error response", data);
        } catch (err) {
          console.error("[clean-unlock] non-JSON error response", err);
        }
        alert(message);
        return;
      }

      const data = (await res.json()) as { url?: string };
      if (data?.url) {
        window.location.href = data.url;
      } else {
        alert(
          "Clean Unlock checkout did not return a URL. Please try again in a moment."
        );
      }
    } catch (err) {
      console.error("[clean-unlock] unexpected error", err);
      alert(
        "Something went wrong starting the Clean Unlock checkout. Please try again."
      );
    }
  };

  const freeRunsLeft = Math.max(DAILY_FREE_LIMIT - usedToday, 0);
  const aiLimitReached = !isPro && usedToday >= DAILY_FREE_LIMIT;
  const shouldEnforceAiLimit = !isDev && aiLimitReached;
  const optimizedHeadline = optResult?.headline ?? "";
  const optimizedSummary = optResult?.summary ?? "";
  const optimizedBullets = optResult?.bullets ?? [];
  const hasOptimizedContent =
    optimizedHeadline ||
    optimizedSummary ||
    (optimizedBullets && optimizedBullets.length > 0);
  const isUnlimitedUser = billingStatus?.isUnlimited ?? false;
  const isCurrentResumeUnlocked =
    (currentResumeHash
      ? billingStatus?.unlockedResumeHashes?.includes(currentResumeHash) ?? false
      : false) ||
    (isDev && isCheckoutSuccess);

  // 🔹 Copy helpers
  const copyTextToClipboard = async (text: string, label: string) => {
    if (!text) return;

    try {
      // Modern Clipboard API (secure contexts like https or localhost)
      if (
        typeof navigator !== "undefined" &&
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === "function"
      ) {
        await navigator.clipboard.writeText(text);
        showToast(`${label} copied to clipboard.`, "success");
        return;
      }

      // Fallback for environments without navigator.clipboard
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);

      showToast(`${label} copied to clipboard.`, "success");
    } catch (err) {
      console.error(err);
      showToast(`Could not copy ${label.toLowerCase()}.`, "error");
    }
  };

  const handleCopyHeadline = () => {
    copyTextToClipboard(optimizedHeadline || "", "Headline");
  };

  const handleCopySummary = () => {
    copyTextToClipboard(optimizedSummary || "", "Summary");
  };

  const handleCopyBullets = () => {
    const text =
      optimizedBullets && optimizedBullets.length > 0
        ? optimizedBullets.join("\n")
        : "";
    copyTextToClipboard(text, "Bullets");
  };

  const buildOptimizedResumeText = () => {
    const sections: string[] = [];
    if (optimizedHeadline) {
      sections.push(`Headline:\n${optimizedHeadline}`);
    }
    if (optimizedSummary) {
      sections.push(`Summary:\n${optimizedSummary}`);
    }
    if (optimizedBullets && optimizedBullets.length > 0) {
      sections.push(
        `Bullets:\n${optimizedBullets.map((bullet) => `• ${bullet}`).join("\n")}`
      );
    }
    if (atsNotes) {
      sections.push(`Notes:\n${atsNotes}`);
    }
    return sections.join("\n\n").trim();
  };

  const cacheResumeStateForCheckout = useCallback(
    (hashOverride?: string | null) => {
      if (typeof window === "undefined") return;
      const keyHash = hashOverride ?? currentResumeHash;
      if (!keyHash) return;

      try {
        const payload = {
          resumeText,
          jobText,
          optResult,
          atsScore,
          matchedKeywords,
          missingKeywords,
          atsNotes,
          optimizedResumeText: buildOptimizedResumeText(),
          savedAt: Date.now(),
        };
        window.localStorage.setItem(
          `resume-cache-${keyHash}`,
          JSON.stringify(payload)
        );
      } catch (err) {
        console.warn("Failed to cache resume before checkout", err);
      }
    },
    [
      currentResumeHash,
      resumeText,
      jobText,
      optResult,
      atsScore,
      matchedKeywords,
      missingKeywords,
      atsNotes,
      buildOptimizedResumeText,
    ]
  );

  const computeResumeHash = async (text: string): Promise<string> => {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  };

  useEffect(() => {
    let isCancelled = false;

    const updateHash = async () => {
      if (!hasOptimizedContent) {
        if (!isCancelled) setCurrentResumeHash(null);
        return;
      }
      const text = buildOptimizedResumeText();
      if (!text) {
        if (!isCancelled) setCurrentResumeHash(null);
        return;
      }
      try {
        const hash = await computeResumeHash(text);
        if (!isCancelled) {
          setCurrentResumeHash(hash);
        }
      } catch (err) {
        console.error("Failed to compute resume hash", err);
        if (!isCancelled) {
          setCurrentResumeHash(null);
        }
      }
    };

    updateHash();
    return () => {
      isCancelled = true;
    };
  }, [optimizedHeadline, optimizedSummary, optimizedBullets, atsNotes, hasOptimizedContent]);

  const downloadFile = async (format: "pdf" | "docx") => {
    if (!ensureCleanDownloadAllowed()) {
      return;
    }
    if (!hasOptimizedContent) {
      showToast("Please run an AI optimization before downloading.", "error");
      return;
    }

    const optimizedResumeText = buildOptimizedResumeText();
    if (!optimizedResumeText) {
      showToast("Nothing to download yet.", "error");
      return;
    }

    const resumeHash = await computeResumeHash(optimizedResumeText);

    const body = {
      optimizedResumeText,
      resumeText,
      jobTitle: null,
      atsScore,
      matchedKeywords,
      missingKeywords,
      resumeHash,
      templateId,
    };

    const endpoint = format === "pdf" ? "/api/export/pdf" : "/api/export/docx";

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        try {
          const data = await res.json();
          if (data?.error === "FREE_PLAN_DOWNLOAD_LIMIT_REACHED") {
            if (isUnlimitedUser || isCurrentResumeUnlocked) {
              showToast("Please try downloading again.", "error");
            } else {
              setShowDownloadLimitModal(true);
            }
          } else {
            alert("Something went wrong while generating your download.");
          }
        } catch {
          alert("Something went wrong while generating your download.");
        }
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = format === "pdf" ? "resume.pdf" : "resume.docx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      showToast(
        format === "pdf" ? "PDF downloaded." : "DOCX downloaded.",
        "success"
      );

      if (!isPro && !resumeCleanUnlocked) {
        incrementCleanDownloads();
      }
    } catch (err) {
      console.error(err);
      showToast("Could not download your resume.", "error");
    }
  };

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setUploadedFileName(null);
      return;
    }

    setUploadedFileName(file.name);
    setUploadError(null);
    setIsUploading(true);
    setOptResult(null);
    setOptError(null);

    try {
      // Fast path for plain text
      if (file.type === "text/plain") {
        const txt = await file.text();
        setResumeText(txt);
        setUploadError(null);
        return;
      }

      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/parse-resume", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        setResumeText("");
        setUploadError(
          typeof data?.error === "string"
            ? data.error
            : "We couldn’t read that file. Try another PDF, DOCX, or TXT."
        );
        return;
      }

      const text = (data?.text ?? "") as string;

      if (!text.trim()) {
        setResumeText("");
        setUploadError(
          "We couldn’t extract any readable text from that file. Please try another version."
        );
        return;
      }

      setResumeText(text);
      setUploadError(null);
    } catch (err) {
      console.error("Upload error:", err);
      setUploadError(
        "Something went wrong while uploading. Please try again in a moment."
      );
    } finally {
      setIsUploading(false);
    }
  }

  async function handleJobDescriptionFileChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) {
      setUploadedJobFileName(null);
      return;
    }

    setUploadedJobFileName(file.name);
    setJobUploadError(null);
    setIsJobUploading(true);

    try {
      if (file.type === "text/plain") {
        const txt = await file.text();
        setJobText(txt);
        return;
      }

      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/parse-job-description", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        setJobUploadError(
          typeof data?.error === "string"
            ? data.error
            : "We couldn’t read that job description file. Try another PDF, DOCX, or TXT."
        );
        return;
      }

      const text = (data?.text ?? "") as string;

      if (!text.trim()) {
        setJobUploadError(
          "We couldn’t extract any readable text from that job description. Please try another version."
        );
        return;
      }

      setJobText(text);
      setJobUploadError(null);
    } catch (err) {
      console.error("Job description upload error:", err);
      setJobUploadError(
        "Something went wrong while uploading the job description. Please try again."
      );
    } finally {
      setIsJobUploading(false);
      e.target.value = "";
    }
  }

  async function handleOptimize() {
    const trimmed = resumeText.trim();
    if (!trimmed) {
      setOptError("Please paste your resume text or upload a resume file first.");
      setOptResult(null);
      resetAtsData();
      return;
    }

    if (shouldEnforceAiLimit) {
      setShowUpgradeModal(true);
      showToast(
        "You’ve used all 5 free AI Runs today. Upgrade to the Unlimited Plan for unlimited AI Runs.",
        "error"
      );
      return;
    }

    setIsOptimizing(true);
    setOptError(null);
    setOptResult(null);
    resetAtsData();

    try {
      const res = await fetch("/api/optimize-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeText: trimmed,
          jobText: jobText.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setOptError(
          typeof data?.error === "string"
            ? data.error
            : "Something went wrong while optimizing your resume."
        );
        setOptResult(null);
        resetAtsData();
        return;
      }

      setOptResult({
        headline: data.headline ?? "",
        summary: data.summary ?? "",
        bullets: Array.isArray(data.bullets) ? data.bullets : [],
      });
      setAtsScore(
        typeof data.atsScore === "number"
          ? data.atsScore
          : data.atsScore
          ? Number(data.atsScore)
          : null
      );
      setMatchedKeywords(
        Array.isArray(data.matchedKeywords) ? data.matchedKeywords : []
      );
      setMissingKeywords(
        Array.isArray(data.missingKeywords) ? data.missingKeywords : []
      );
      setAtsNotes(typeof data.notes === "string" ? data.notes : "");

      const newVersion: OptimizationVersion = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: new Date().toISOString(),
        resumeText: resumeText || "",
        jobDescription: jobText || "",
        headline: data.headline || "",
        summary: data.summary || "",
        bullets: Array.isArray(data.bullets) ? data.bullets : [],
        atsScore:
          typeof data.atsScore === "number"
            ? data.atsScore
            : data.atsScore
            ? Number(data.atsScore)
            : null,
        matchedKeywords: Array.isArray(data.matchedKeywords)
          ? data.matchedKeywords
          : [],
        missingKeywords: Array.isArray(data.missingKeywords)
          ? data.missingKeywords
          : [],
        notes: typeof data.notes === "string" ? data.notes : "",
      };

      setVersions((prev) => [newVersion, ...prev]);
      incrementUsage();
    } catch (err) {
      console.error("Optimize error:", err);
      setOptError("Request failed. Please try again in a moment.");
      setOptResult(null);
      resetAtsData();
    } finally {
      setIsOptimizing(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {toast && (
        <div className="fixed top-4 right-4 z-50">
          <div
            className={`rounded-lg px-4 py-2 text-sm shadow-lg border ${
              toast.type === "success"
                ? "bg-emerald-500 text-white border-emerald-600"
                : "bg-rose-500 text-white border-rose-600"
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}

      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <span className="text-lg font-semibold text-slate-900">ResumeSignal</span>
          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-600">
            <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              {isPro ? "Unlimited Plan" : "Free Plan"}
            </span>
            {signedInEmail && (
              <span className="text-xs text-slate-500">
                Signed in as{" "}
                <span className="font-semibold text-slate-800">{signedInEmail}</span>
              </span>
            )}
            <button
              type="button"
              onClick={handleAuthSignOut}
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
          <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="space-y-6">
              <div className="space-y-2">
                <h2 className="text-2xl font-semibold text-slate-900">Get your resume ready for ATS and recruiters</h2>
                <p className="text-sm text-slate-600">
                  Paste your resume or upload a file, then optionally add a job description for tailoring.
                </p>
              </div>

              {signedInEmail ? (
                <p className="text-sm text-slate-600">
                  Signed in as{" "}
                  <span className="font-medium text-slate-800">
                    {displayName} ({signedInEmail})
                  </span>
                  . Your versions are saved automatically.
                </p>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <p className="text-sm font-semibold text-slate-800">Sign in to sync your history</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="Your name"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400"
                    />
                    <input
                      type="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="Your email"
                      className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-400"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSignIn}
                    className="inline-flex justify-center rounded-full bg-slate-900 text-white px-4 py-2 text-sm font-semibold hover:bg-slate-800"
                  >
                    Sign in & sync
                  </button>
                </div>
              )}

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-800">
                    Upload PDF, DOCX, or TXT
                  </label>
                  <label
                    htmlFor="resume-upload"
                    className="inline-flex w-full items-center justify-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:border-teal-500 hover:text-teal-600 cursor-pointer"
                  >
                    Upload resume
                  </label>
                  <input
                    id="resume-upload"
                    type="file"
                    accept=".txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={handleFileChange}
                    disabled={isUploading}
                    className="sr-only"
                  />
                  {uploadedFileName ? (
                    <p className="mt-1 text-xs text-slate-500">
                      Selected: {uploadedFileName}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-slate-500">No file selected yet.</p>
                  )}
                  {isUploading && (
                    <p className="text-xs text-slate-500">
                      Uploading and extracting your file…
                    </p>
                  )}
                  {uploadError ? (
                    <p className="text-xs text-rose-600">{uploadError}</p>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Tip: PDFs and DOCX with selectable text work best. Scanned images may fail.
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-800">Your resume</label>
                  <textarea
                    className="w-full min-h-[220px] rounded-2xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-400"
                    placeholder="Paste your current resume here..."
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-slate-800">
                    Job description (optional)
                  </label>
                  <button
                    type="button"
                    onClick={() => jdFileInputRef.current?.click()}
                    className="inline-flex items-center rounded-full border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-teal-500 hover:text-teal-600"
                  >
                    Upload job description
                  </button>
                  <input
                    ref={jdFileInputRef}
                    type="file"
                    accept=".txt,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={handleJobDescriptionFileChange}
                    className="hidden"
                  />
                </div>
                <p className="text-xs text-slate-500">
                  Paste the job posting or upload a PDF/DOCX/TXT to tailor your resume more precisely.
                </p>
                {uploadedJobFileName && (
                  <p className="text-xs text-slate-500">
                    Selected JD file: {uploadedJobFileName}
                  </p>
                )}
                {isJobUploading && (
                  <p className="text-xs text-slate-500">
                    Uploading and extracting the job description…
                  </p>
                )}
                {jobUploadError && (
                  <p className="text-xs text-rose-600">{jobUploadError}</p>
                )}
                <textarea
                  className="w-full min-h-[140px] rounded-2xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-400"
                  placeholder="Paste the job description here to tailor your resume to that role..."
                  value={jobText}
                  onChange={(e) => setJobText(e.target.value)}
                />
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => {
                    if (shouldEnforceAiLimit) {
                      setShowUpgradeModal(true);
                      return;
                    }
                    handleOptimize();
                  }}
                  disabled={isOptimizing}
                  className={`w-full inline-flex justify-center rounded-full px-4 py-3 text-sm font-semibold shadow-sm ${
                    isOptimizing
                      ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                      : shouldEnforceAiLimit
                      ? "bg-[#0D9488] text-white hover:bg-[#0b8077]"
                      : "bg-slate-900 text-white hover:bg-slate-800"
                  }`}
                >
                  {isOptimizing
                    ? "Optimizing…"
                    : shouldEnforceAiLimit
                    ? "Upgrade to Unlimited Plan"
                    : "Optimize my resume"}
                </button>
                <p className="text-xs text-slate-500">
                  {isPro
                    ? "Unlimited Plan: unlimited AI Runs."
                    : freeRunsLeft > 0
                    ? `You have ${freeRunsLeft} of ${DAILY_FREE_LIMIT} free AI Runs today.`
                    : "You've used all 5 free AI Runs today."}
                </p>
                {optError && <p className="text-sm text-rose-600">{optError}</p>}
              </div>

              {shouldEnforceAiLimit && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-2">
                  <p className="text-sm font-semibold text-amber-900">Need more AI Runs?</p>
                  <p className="text-xs text-amber-800">
                    Upgrade to the Unlimited Plan for unlimited AI Runs across all resumes while your subscription is active.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowUpgradeModal(true)}
                    className="inline-flex justify-center rounded-full bg-amber-600 text-white px-4 py-2 text-xs font-semibold hover:bg-amber-500"
                  >
                    Upgrade to Unlimited Plan
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 space-y-6 shadow-sm">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Optimized resume preview</p>
                    <p className="text-xs text-slate-500">Your latest AI rewrite appears below.</p>
                  </div>
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    {atsScore !== null ? `ATS Score: ${atsScore}%` : "ATS score pending"}
                  </span>
                </div>

                {hasOptimizedContent ? (
                  <div className="space-y-5">
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-slate-800">Headline</h3>
                        <button
                          type="button"
                          onClick={handleCopyHeadline}
                          className="text-xs text-slate-600 hover:text-slate-900"
                        >
                          Copy
                        </button>
                      </div>
                      <p className="mt-2 text-sm text-slate-700">
                        {optimizedHeadline || "No headline generated yet."}
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-slate-800">Summary</h3>
                        <button
                          type="button"
                          onClick={handleCopySummary}
                          className="text-xs text-slate-600 hover:text-slate-900"
                        >
                          Copy
                        </button>
                      </div>
                      <p className="mt-2 whitespace-pre-line text-sm text-slate-700">
                        {optimizedSummary || "No summary generated yet."}
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-slate-800">Optimized bullets</h3>
                        <button
                          type="button"
                          onClick={handleCopyBullets}
                          className="text-xs text-slate-600 hover:text-slate-900"
                        >
                          Copy all
                        </button>
                      </div>
                      {optimizedBullets && optimizedBullets.length > 0 ? (
                        <ul className="mt-2 list-disc list-inside space-y-1 text-sm text-slate-700">
                          {optimizedBullets.map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-sm text-slate-600">No bullets generated yet.</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-600">
                    Run an AI Run to see your improved headline, summary, and bullet points.
                  </p>
                )}

                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  {atsNotes && (
                    <p className="text-sm text-slate-700">{atsNotes}</p>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">Matched keywords</p>
                      {matchedKeywords && matchedKeywords.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {matchedKeywords.map((kw, i) => (
                            <span
                              key={`${kw}-${i}`}
                              className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800"
                            >
                              {kw}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-2 text-xs text-slate-500">No matched keywords yet.</p>
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">Missing keywords</p>
                      {missingKeywords && missingKeywords.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {missingKeywords.map((kw, i) => (
                            <span
                              key={`${kw}-${i}`}
                              className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800"
                            >
                              {kw}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-2 text-xs text-slate-500">Nothing missing yet.</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 mt-4">
                  <span className="text-sm font-semibold text-slate-800">
                    Template:
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setTemplateId("classic")}
                      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
                        templateId === "classic"
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-700 border-slate-300"
                      }`}
                    >
                      Classic
                    </button>
                    <button
                      type="button"
                      onClick={() => setTemplateId("modern")}
                      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
                        templateId === "modern"
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-700 border-slate-300"
                      }`}
                    >
                      Modern
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => downloadFile("pdf")}
                    className="inline-flex justify-center rounded-full bg-[#0D9488] text-white px-4 py-2 text-sm font-semibold hover:bg-[#0b8077]"
                  >
                    Download as PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadFile("docx")}
                    className="inline-flex justify-center rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-500"
                  >
                    Download as Word
                  </button>
                </div>
                {isPro ? (
                  <p className="mt-2 text-xs text-slate-500">
                    Unlimited Plan: unlimited AI Runs and watermark-free downloads on all resumes while your subscription is active.
                  </p>
                ) : resumeCleanUnlocked ? (
                  <p className="mt-2 text-xs text-slate-500">
                    Clean Unlock: this resume has unlimited watermark-free PDF &amp; Word downloads.
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">
                    {usageSummary ? (
                      <>
                        You have used{" "}
                        <span className="font-semibold">
                          {Math.min(
                            usageSummary.downloadsThisMonth,
                            usageSummary.freeLimit
                          )}
                        </span>{" "}
                        of {usageSummary.freeLimit} free watermark-free downloads
                        this month on the Free Plan.
                      </>
                    ) : (
                      <>
                        You get up to 5 free watermark-free downloads this month
                        on the Free Plan.
                      </>
                    )}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {versions.length > 0 && (
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-lg font-semibold text-slate-900">Version history</h2>
              <p className="text-xs text-slate-500">Click a version to reload its results.</p>
            </div>
            <div className="space-y-3">
              {versions.map((v, index) => {
                const createdDate = new Date(v.createdAt);
                const label =
                  createdDate.toLocaleDateString() +
                  " " +
                  createdDate.toLocaleTimeString();

                return (
                  <div
                    key={v.id}
                    className="flex items-center justify-between border border-slate-200 rounded-2xl px-4 py-3 text-sm bg-slate-50"
                  >
                    <div className="flex flex-col">
                      <span className="font-medium text-slate-800">
                        Version {versions.length - index}
                      </span>
                      <span className="text-xs text-slate-500">{label}</span>
                      {typeof v.atsScore === "number" && (
                        <span className="text-xs text-emerald-700">
                          ATS Score: {v.atsScore}%
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleLoadVersion(v)}
                      className="text-xs font-semibold text-slate-700 border border-slate-300 rounded-full px-3 py-1 hover:border-slate-500"
                    >
                      Load
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <UpgradeToProModal
        open={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        onUpgrade={handleUpgradeToPro}
      />
      <CleanUnlockModal
        open={showDownloadLimitModal}
        onClose={() => setShowDownloadLimitModal(false)}
        onUnlockClean={handleCleanUnlockClick}
        onUpgradeToUnlimited={handleUpgradeToPro}
        isUnlimited={isUnlimitedUser}
        isResumeUnlocked={isCurrentResumeUnlocked}
      />
    </div>
  );
}
