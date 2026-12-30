import { lazy, Suspense, useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "./lib/firebase";
import { completeRedirectSignIn, isCancelledSignIn, signInWithGoogle, signOutUser } from "./lib/auth";
import { Privacy } from "./components/Privacy";
import { cleanup } from "./lib/rights";
import { friendlyError } from "./lib/errors";
import { Brand, Spinner, ToastProvider, useToast } from "./components/ui";
import { useTheme } from "./hooks/hooks";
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

function AppContent() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [gate, setGate] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const { theme, toggle } = useTheme();
  const toast = useToast();

  useEffect(() => {
    completeRedirectSignIn().catch((error) => {
      if (!isCancelledSignIn(error))
        toast.error(friendlyError(error, "Google sign-in could not be completed."));
    });

    return onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
      if (!currentUser) setAllowed(false);
    });
  }, [toast]);

  useEffect(() => {
    if (!user || !allowed) return;
    const check = () =>
      cleanup(user).catch(() =>
        toast.error("Could not run retention check. Reopen your workspace to retry."),
      );
    void check();
    const timer = setInterval(check, 86400000);
    return () => clearInterval(timer);
  }, [user, allowed, toast]);

  async function handleSignIn() {
    if (user) {
      setAllowed(true);
      setGate(false);
      return;
    }
    try {
      setAuthLoading(true);
      await signInWithGoogle();
      if (auth.currentUser) {
        setAllowed(true);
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
      await signOutUser();
      window.location.hash = "";
      toast.info("You've been signed out.");
    } catch (error) {
      toast.error(friendlyError(error, "Sign-out failed. Please try again."));
    }
  }

  if (loading) return <LoadingScreen label="Loading CareerForge AI…" />;
  if (user && allowed) {
    return (
      <Suspense fallback={<LoadingScreen label="Opening your workspace…" />}>
        <Dashboard user={user} onSignOut={handleSignOut} theme={theme} onToggleTheme={toggle} />
      </Suspense>
    );
  }
  return (
    <>
      <Landing onSignIn={() => setGate(true)} loading={authLoading} theme={theme} onToggleTheme={toggle} />
      {user && (
        <button className="btn btn-secondary" onClick={handleSignOut}>
          Sign out
        </button>
      )}
      <Privacy user={user} />
      {gate && (
        <Privacy
          user={user}
          login
          pending={authLoading}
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
