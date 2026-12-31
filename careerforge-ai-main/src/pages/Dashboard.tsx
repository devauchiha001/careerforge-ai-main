import {AnimatePresence,motion,useReducedMotion} from "framer-motion";
import {ThemeGlyph} from "../components/Motion";
import { Privacy } from "../components/Privacy";
import { lazy, Suspense, useEffect, useState } from "react";
import { onIdTokenChanged } from "firebase/auth";
import { auth } from "../lib/firebase";
import type { User } from "firebase/auth";
import { BriefcaseBusiness, FileText, LayoutDashboard, LogOut, Shield, Menu, Search, Target, UserRound, X } from "lucide-react";
import { Alert, Brand, Spinner } from "../components/ui";
import { navigate, useHashRoute, useUserData, type Theme } from "../hooks/hooks";
import { friendlyError } from "../lib/errors";
import type { UserData } from "../lib/database";
import Overview from "./Overview";
const ResumePage = lazy(() => import("./ResumePage"));
const JobMatchPage = lazy(() => import("./JobMatchPage"));
const ApplicationsPage = lazy(() => import("./ApplicationsPage"));
const ProfilePage = lazy(() => import("./ProfilePage"));
const JobsPage = lazy(() => import("./JobsPage"));

export type Workspace = UserData & { user: User };

const AdminPage = lazy(() => import("./AdminPage"));
const baseNav = [
  { page: "overview", label: "Overview", icon: LayoutDashboard },
  { page: "resume", label: "Resume Analyzer", icon: FileText },
  { page: "match", label: "Job Match", icon: Target },
  { page: "jobs", label: "Related Jobs", icon: Search },
  { page: "applications", label: "Applications", icon: BriefcaseBusiness },
  { page: "profile", label: "Profile", icon: UserRound },
] as const;

type Props = { user: User; onSignOut: () => void; theme: Theme; onToggleTheme: () => void };

export default function Dashboard({ user, onSignOut, theme, onToggleTheme }: Props) {
  const route = useHashRoute();
  const data = useUserData(user.uid);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [adminUid, setAdminUid] = useState<string>();
  useEffect(() => {
    let sequence = 0;
    const stop = onIdTokenChanged(auth, current => {
      const ticket = ++sequence;
      setAdminUid(undefined);
      if (current?.uid === user.uid) {
        current.getIdTokenResult().then(token => {
          if (ticket === sequence && token.claims.admin === true) setAdminUid(current.uid);
        }).catch(() => {});
      }
    });
    return () => { sequence++; stop(); };
  }, [user.uid]);
  const reduce=useReducedMotion();
  const NAV = adminUid === user.uid ? [...baseNav, {page:"admin", label:"Admin", icon:Shield}] : baseNav;
  const active = NAV.some((n) => n.page === route.page) ? route.page : "overview";
  const ws: Workspace = { ...data, user };

  useEffect(() => {
    setDrawerOpen(false);
    document.getElementById("workspace")?.focus();
    window.scrollTo({ top: 0 });
  }, [route.page, route.id]);

  useEffect(()=>{
    if (!drawerOpen) return;
    const close = (e:KeyboardEvent)=>{
      if(e.key==="Escape" && !document.querySelector("dialog[open]")) setDrawerOpen(false);
    };
    const media=matchMedia("(max-width:960px)");
    const reset=()=>setDrawerOpen(false);
    media.addEventListener("change",reset);
    document.addEventListener("keydown",close);
    document.querySelector<HTMLElement>(".sidebar .show-mobile")?.focus();
    return ()=>{
      document.removeEventListener("keydown",close);
      media.removeEventListener("change",reset);
      document.querySelector<HTMLElement>(".topbar .show-mobile")?.focus();
    };
  },[drawerOpen]);
  const displayName = data.profile?.displayName || user.displayName || user.email || "Account";
  const counts: Record<string, number | undefined> = {
    match: data.analyses.length || undefined,
    jobs: data.savedJobs.length || undefined,
    applications: data.applications.length || undefined,
  };

  return (
    <div className="shell">
      <aside id="navigation" className={`sidebar ${drawerOpen ? "open" : ""}`} aria-label="Main navigation">
        <div className="sidebar-head">
          <a onClick={() => setDrawerOpen(false)} href="#/overview" className="brand-link"><Brand /></a>
          <button className="icon-btn show-mobile" onClick={() => setDrawerOpen(false)} aria-label="Close menu"><X size={20} /></button>
        </div>
        <nav className="side-nav">
          {NAV.map(({ page, label, icon: Icon }) => (
            <a onClick={() => setDrawerOpen(false)} key={page} href={`#/${page}`} className={`side-link ${active === page ? "active" : ""}`} aria-current={active === page ? "page" : undefined}>
              <Icon size={18} /> <span>{label}</span>
              {counts[page] ? <span className="count">{counts[page]}</span> : null}
            </a>
          ))}
        </nav>
        <div className="sidebar-foot"><Privacy user={user}/>
          <div className="user-chip">
            <Avatar user={user} />
            <div className="user-meta">
              <strong>{displayName}</strong>
              <span>{user.email}</span>
            </div>
          </div>
          <button className="btn btn-ghost btn-block" onClick={onSignOut}><LogOut size={16} /> Sign out</button>
        </div>
      </aside>
      {drawerOpen && <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)} />}

      <div className="main" inert={drawerOpen}>
        <header className="topbar">
          <button aria-expanded={drawerOpen} aria-controls="navigation" className="icon-btn show-mobile" onClick={() => setDrawerOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
          <span className="show-mobile"><Brand /></span>
          <div className="topbar-title hide-mobile">{NAV.find((n) => n.page === active)?.label}</div>
          <div className="topbar-actions">
            <button className="icon-btn" onClick={onToggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
              <ThemeGlyph dark={theme==="dark"}/>
            </button>
            <button className="avatar-btn" onClick={() => navigate("profile")} aria-label="Open profile"><Avatar user={user} /></button>
          </div>
        </header>

        <main id="workspace" tabIndex={-1} className="content">
          {data.error && (
            <Alert tone="error">
              <strong>Couldn't load your workspace.</strong> {friendlyError(data.error)} <button className="btn btn-secondary" onClick={()=>location.reload()}>Retry</button>
            </Alert>
          )}
          {data.loading ? (
            <div className="page-loading"><Spinner size={22} label="Loading your workspace…" /></div>
          ) : (
            <AnimatePresence initial={false} mode="popLayout">
            <motion.div className="page" key={active+":"+route.id}
              initial={reduce?false:{opacity:0,y:20}} animate={{opacity:1,y:0}} exit={{opacity:0,y:reduce?0:-20}}
              transition={{duration:reduce?0:.4,ease:"easeInOut"}}>
              <Suspense fallback={<div role="status">Loading page…<div className="skeleton"/><div className="skeleton short"/></div>}>
              {active === "admin" && adminUid === user.uid && <AdminPage key={user.uid} />}
              {active === "overview" && <Overview ws={ws} />}
              {active === "resume" && <ResumePage ws={ws} />}
              {active === "match" && <JobMatchPage ws={ws} analysisId={route.id} />}
              {active === "jobs" && <JobsPage ws={ws} jobId={route.id} />}
              {active === "applications" && <ApplicationsPage ws={ws} />}
              {active === "profile" && <ProfilePage ws={ws} theme={theme} onToggleTheme={onToggleTheme} onSignOut={onSignOut} />}
              </Suspense>
            </motion.div></AnimatePresence>
          )}
        </main>
      </div>
    </div>
  );
}

export function Avatar({ user, size = 34 }: { user: User; size?: number }) {

  const initials = (user.displayName || user.email || "?").split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span className="avatar" style={{ width: size, height: size }}>
      <span aria-hidden="true">{initials}</span>
    </span>
  );
}
