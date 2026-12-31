import { lazy, Suspense, useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { Privacy } from "./components/Privacy";
import { friendlyError } from "./lib/errors";
import { Brand, Spinner, ToastProvider, useToast } from "./components/ui";
import { useTheme } from "./hooks/theme";
import Landing from "./pages/Landing";

const Dashboard = lazy(() => import("./pages/Dashboard"));

function LoadingScreen({ label }: { label: string }) {
  return (
    <div className="loading-screen">
      <div className="loader-mark">
        <Brand compact />
      </div>
      <Spinner label={label} />
    </div>
  );
}

function needsSession() {
  try {
    return Object.keys(sessionStorage).some(key => key.startsWith("firebase:"));
  } catch { return true; }
}

function AppContent() {
  const [user, setUser] = useState<User | null>(null);
  const [requested, requestSession] = useState(needsSession);
  const [loading, setLoading] = useState(requested);
  const [allowedUid, setAllowed] = useState<string | null>(null);
  const allowed = !!user && allowedUid === user.uid;
  const [gate, setGate] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const { theme, toggle } = useTheme();
  const toast = useToast();

  useEffect(() => {
    if (!requested) return;
    let active = true;
    let stop: (() => void) | undefined;
    import("./lib/session").then(session => {
      if (!active) return;
      session.completeRedirectSignIn().catch(error => {
        if (active && !session.isCancelledSignIn(error))
          toast.error(friendlyError(error, "Google sign-in could not be completed."));
      });
      stop = session.onAuthStateChanged(session.auth, current => {
        setUser(current);
        setLoading(false);
        if (!current) setAllowed(null);
      });
    }).catch(() => {
      if (!active) return;
      setGate(false);
      setLoading(false);
      requestSession(false);
      toast.error("Could not load sign-in. Check your connection and try again.");
    });
    return () => { active = false; stop?.(); };
  }, [requested, toast]);

  useEffect(() => {
    if (!user || !allowed) return;
    const check = () =>
      import("./lib/rights").then(r => r.cleanup(user)).catch(() =>
        toast.error("Could not run retention check. Reopen your workspace to retry."),
      );
    void check();
    const timer = setInterval(check, 86400000);
    return () => clearInterval(timer);
  }, [user, allowed, toast]);

  async function handleSignIn() {
    if (user) {
      setAllowed(user.uid);
      setGate(false);
      return;
    }
    const {auth,signInWithGoogle,isCancelledSignIn} = await import("./lib/session");
    try {
      setAuthLoading(true);
      await signInWithGoogle();
      if (auth.currentUser) {
        setAllowed(auth.currentUser.uid);
        setGate(false);
      }
    } catch (error) {
      if (!isCancelledSignIn(error)) {
        toast.error(
          friendlyError(
            error,
            "Google sign-in could not be completed. Please check Firebase Authentication and try again.",
          ),
        );
      }
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSignOut() {
    try {
      await (await import("./lib/session")).signOutUser();
      window.location.hash = "";
      toast.info("You've been signed out.");
    } catch (error) {
      toast.error(friendlyError(error, "Sign-out failed. Please try again."));
    }
  }


  if (user && allowed) {
    return (
      <Suspense fallback={<LoadingScreen label="Opening your workspace…" />}>
        <Dashboard key={user.uid} user={user} onSignOut={handleSignOut} theme={theme} onToggleTheme={toggle} />
      </Suspense>
    );
  }
  return (
    <>
      <Landing onSignIn={() => { if (!requested) {setLoading(true); requestSession(true);} setGate(true); }} loading={authLoading} theme={theme} onToggleTheme={toggle} />
      {user && (
        <button className="btn btn-secondary" onClick={handleSignOut}>
          Sign out
        </button>
      )}
      <Privacy key={user?.uid} user={user} />
      {gate && (
        <Privacy
          user={user}
          login
          pending={authLoading || loading}
          onAccept={handleSignIn}
          cancel={() => setGate(false)}
        />
      )}
    </>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}
