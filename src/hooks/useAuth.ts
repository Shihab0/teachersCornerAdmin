import { useEffect } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { auth, googleProvider } from "../lib/firebase";
import { useStore } from "../store/useStore";
import { ALLOWED_EMAILS, isAdminEmail } from "../constants";
import { toast } from "sonner";

export const AUTH_HINT_KEY = "tc_auth_hint";

export const dismissPwaLoader = () => {
  const loader = document.getElementById("pwa-loader");
  if (loader && loader.dataset.dismissed !== "1") {
    loader.dataset.dismissed = "1";
    loader.style.opacity = "0";
    loader.style.visibility = "hidden";
    loader.style.pointerEvents = "none";
    setTimeout(() => loader.remove(), 220);
  }
};

export const useAuth = () => {
  const { setUser, setIsAdmin, setAuthLoading, setIsLoading } = useStore();

  useEffect(() => {
    const hasAdminHint = typeof window !== "undefined" && localStorage.getItem(AUTH_HINT_KEY) === "1";

    // Public visitors do not need to wait for Firebase Auth roundtrip before seeing the landing page
    if (!hasAdminHint) {
      requestAnimationFrame(() => dismissPwaLoader());
    }

    const safetyTimeout = setTimeout(() => {
      dismissPwaLoader();
      setAuthLoading(false);
    }, 3500);

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      clearTimeout(safetyTimeout);
      setUser(currentUser);

      if (currentUser && currentUser.email && isAdminEmail(currentUser.email)) {
        if (currentUser.emailVerified) {
          try {
            localStorage.setItem(AUTH_HINT_KEY, "1");
          } catch {}
          setIsAdmin(true);
        } else {
          try {
            localStorage.removeItem(AUTH_HINT_KEY);
          } catch {}
          setIsAdmin(false);
          setIsLoading(false);
          toast.error("অ্যাডমিন অ্যাক্সেসের জন্য ইমেইল ভেরিফায়েড হতে হবে।");
        }
      } else {
        try {
          localStorage.removeItem(AUTH_HINT_KEY);
        } catch {}
        setIsAdmin(false);
        setIsLoading(false);
      }
      setAuthLoading(false);
      dismissPwaLoader();
    });

    return () => {
      unsubscribe();
      clearTimeout(safetyTimeout);
    };
  }, [setUser, setIsAdmin, setAuthLoading, setIsLoading]);

  const handleLogin = async () => {
    if (!window.navigator.onLine) {
      toast.error("আপনার ইন্টারনেট সংযোগ নেই। অনুগ্রহ করে সংযোগ চেক করুন।");
      return;
    }
    try {
      setAuthLoading(true);
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.error("Login failed:", error);
      if (error.code === "auth/popup-blocked") {
        toast.error("পপ-আপ ব্লক করা হয়েছে। অনুগ্রহ করে ব্রাউজারের পপ-আপ অপশনটি চালু করুন।");
      } else if (error.code === "auth/network-request-failed") {
        toast.error("নেটওয়ার্ক সমস্যা। আপনার ইন্টারনেট সংযোগ চেক করুন এবং আবার চেষ্টা করুন।");
      } else {
        toast.error("লগইন ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।");
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => signOut(auth);

  return { handleLogin, handleLogout };
};
