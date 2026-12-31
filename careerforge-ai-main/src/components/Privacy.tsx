import { useEffect, useRef, useState } from "react";
import type { User } from "firebase/auth";
const rights = () => import("../lib/rights");
import { remembersTheme, setRemember } from "../lib/storage";

type Section =
  "Privacy policy" | "Terms and conditions" | "Cookie preferences" | "My data" | "Account access";
const sections: Section[] = ["Privacy policy", "Terms and conditions", "Cookie preferences", "My data"];
export function Privacy({
  user,
  login,
  pending = false,
  cancel,
  onAccept,
}: {
  user: User | null;
  login?: boolean;
  pending?: boolean;
  cancel?: () => void;
  onAccept?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [page, change] = useState<Section>(login ? "Account access" : "Privacy policy");
  const [accepted, agree] = useState(false);
  const [remember, remembered] = useState(remembersTheme);
  const [limit, setDays] = useState<number | null>(null);
  const [confirm, ask] = useState(false);
  const [message, say] = useState("");
  const [busy, working] = useState(false);
  useEffect(() => {
    if (login) dialog.current?.showModal();
  }, [login]);
  useEffect(() => {
    if (!user || page !== "My data") return;
    let active = true;
    rights().then(r => r.readLimit(user))
      .then((s) => {
        if (active) setDays(s.val()?.days || 0);
      })
      .catch(() => {
        if (active) say("Could not load the retention setting.");
      });
    return () => {
      active = false;
    };
  }, [user, page]);
  function select(section: Section) {
    change(section);
    remembered(remembersTheme());
    say("");
    ask(false);
    if (!dialog.current?.open) dialog.current?.showModal();
    dialog.current?.scrollTo(0, 0);
    dialog.current?.querySelector("h2")?.focus();
  }
  async function run(action: () => Promise<void>, success: string) {
    working(true);
    say("");
    try {
      await action();
      say(success);
      ask(false);
    } catch (error) {
      say(error instanceof Error ? error.message : "Request failed. Please retry.");
    } finally {
      working(false);
    }
  }
  return (
    <>
      {!login && (
        <div className="policy-links">
          {sections.map((s) => (
            <button key={s} onClick={() => select(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      <dialog
        className="policy"
        ref={dialog}
        aria-label={page}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => {
          ask(false);
          agree(false);
          cancel?.();
        }}
      >
        <button
          className="btn btn-secondary close-policy"
          disabled={busy}
          onClick={() => dialog.current?.close()}
        >
          {login ? "Cancel" : "Close"}
        </button>
        <h2 tabIndex={-1}>{page}</h2>
        <div className="policy-links">
          {(login ? (["Account access", ...sections] as Section[]) : sections).map((s) => (
            <button
              key={s}
              disabled={busy}
              aria-current={page === s ? "page" : undefined}
              onClick={() => select(s)}
            >
              {s}
            </button>
          ))}
        </div>
        {page === "Privacy policy" && (
          <>
            <p>CareerForge AI · 30 December 2026</p>
            <h3>Before sign-in</h3>
            <p>
              The sample compares skills locally. Hosting providers receive connection information such as
              your IP address. Avoid entering confidential information.
            </p>
            <h3>Your workspace</h3>
            <p>
              Google authenticates you through Firebase and provides account details such as your name, email
              and profile image. We use your account ID to keep your workspace together. Firebase Realtime
              Database stores profile fields you save, extracted resume text, contact details, file name, job
              descriptions, match results, drafts, saved jobs, notes and applications. Resume parsing runs in
              the browser. Authorized administrators can see your account ID, name, email, verification and account status, creation date and last sign-in to manage accounts and measure usage. The original PDF is not uploaded by the parser.
            </p>
            <h3>External services</h3>
            <p>
              Job browsing contacts employer boards on Greenhouse, Lever, Ashby, Jobicy and Firebase. Providers receive
              network information. Following a job link opens a separate site with its own policies. If you
              enable Gemini for a draft, the app sends the draft type and confirmed skill names in the displayed prompt through an authenticated server function to Google. A request counter uses a different hashed account identifier each minute. Daily cleanup removes expired counters. Raw documents and contact details are excluded. Templates do not
              use Gemini.
            </p>
            <h3>Retention and requests</h3>
            <p>
              Use My data to download your records, choose a 30 or 90 day cleanup period, or delete your
              account. Without cleanup, workspace records remain until you remove them. Cleanup runs when the
              workspace opens and daily while active. A daily server sweep covers inactive accounts when enabled by the operator. Previous resume versions follow the same retention policy. Your profile, including imported skills, and sign-in account remain until you delete
              them. Older accounts may have saved name, email and photo fields.
            </p>
            <p>
              Deletion covers the active workspace and Firebase sign-in account. Separate copies, downloads,
              provider logs and backups may have different lifetimes. See{" "}
              <a href="https://firebase.google.com/support/privacy" target="_blank" rel="noreferrer">
                Firebase privacy information
              </a>
              . Device storage can be managed in Cookie preferences.
            </p>
          </>
        )}
        {page === "Terms and conditions" && (
          <>
            <p>CareerForge AI · 30 December 2026</p>
            <h3>Using the service</h3>
            <p>
              Use your own account and only submit material you have permission to use. Keep your login
              secure. Do not impersonate others, misuse personal data or disrupt the service. You retain
              rights to your material and permit processing to provide the features you choose.
            </p>
            <h3>Decisions and applications</h3>
            <p>
              Matches are estimates. Listings can change or expire. Check employer details and review each
              draft for errors before sharing. CareerForge does not guarantee interviews, eligibility,
              employment or an employer’s screening score. You decide where to apply.
            </p>
            <h3>Leaving</h3>
            <p>
              You can decline and use the sample, sign out, export your information or delete your account.
              External providers have separate terms. Nothing here limits rights you have under applicable
              law.
            </p>
          </>
        )}
        {page === "Cookie preferences" && (
          <>
            <p>
              Sign-in uses essential Firebase session storage. Google may set cookies during authentication.
              CareerForge does not enable advertising or analytics cookies. Unsaved job results are cached in
              memory. Jobs you save are stored in your account.
            </p>
            <p>
              Optional storage remembers your theme on this device for up to 30 days. Expired preferences are
              removed on return. You can change this choice anytime.
            </p>
            <div className="policy-links">
              {[false, true].map((value) => (
                <button
                  key={String(value)}
                  aria-pressed={remember === value}
                  onClick={() => {
                    try {
                      setRemember(value);
                      remembered(remembersTheme());
                      say("Preference updated.");
                    } catch {
                      say("Device storage unavailable. Optional storage remains off.");
                    }
                  }}
                >
                  {value ? "Remember theme" : "Essential only"}
                </button>
              ))}
            </div>
          </>
        )}
        {page === "Account access" && (
          <>
            <p>
              {user
                ? "Continue to your workspace."
                : "Google handles sign-in. CareerForge never asks for your Google password."}{" "}
              The sample works without an account.
            </p>
            <label>
              <input type="checkbox" checked={accepted} onChange={(e) => agree(e.target.checked)} /> I accept
              the Terms and conditions and Privacy policy.
            </label>
            <button className="btn btn-primary" disabled={!accepted || pending} onClick={onAccept}>
              {pending ? "Connecting…" : user ? "Open workspace" : "Continue with Google"}
            </button>
          </>
        )}
        {page === "My data" &&
          (!user ? (
            <p>Sign in to access your own records. Use My data in the workspace to export or delete them.</p>
          ) : (
            <>
              <p>
                Signed in as {user.email || user.displayName || "current user"}. Your export includes
                sensitive information. Store it privately.
              </p>
              <button
                className="btn btn-secondary"
                disabled={busy}
                onClick={() => run(async () => (await rights()).exportData(user), "JSON download requested.")}
              >
                Download my data
              </button>
              <h3>Automatic cleanup</h3>
              <p>
                Current setting ·{" "}
                {limit === null ? "Loading…" : limit ? limit + " days" : "Keep until deleted"}
              </p>
              <p>
                Deletes resumes, analyses with drafts, applications and saved jobs after the selected number
                of days from their last update or upload. Existing records receive the full period from
                activation. Changing the period restarts it. Cleanup runs on workspace entry and daily while
                open. Deletion cannot be undone.
              </p>
              <div className="policy-links">
                {[0, 30, 90].map((days) => (
                  <button
                    key={days}
                    disabled={busy || limit === null || limit === days}
                    aria-pressed={limit === days}
                    onClick={() =>
                      run(async () => {
                        await (await rights()).setLimit(user, days);
                        setDays(days);
                      }, "Retention updated.")
                    }
                  >
                    {days ? days + " days" : "Keep until deleted"}
                  </button>
                ))}
              </div>
              {!confirm ? (
                <button className="btn btn-secondary" disabled={busy} onClick={() => ask(true)}>
                  Delete my account
                </button>
              ) : (
                <>
                  <p>
                    This permanently removes your CareerForge profile, resume, saved jobs, analyses,
                    applications and sign-in account. Your Google account stays intact. Download a copy first
                    if needed.
                  </p>
                  <button className="btn btn-secondary" disabled={busy} onClick={() => ask(false)}>
                    Cancel deletion
                  </button>
                  <button
                    className="btn btn-secondary"
                    disabled={busy}
                    onClick={() => run(async () => (await rights()).erase(user), "Deletion complete.")}
                  >
                    Permanently delete my data and account
                  </button>
                </>
              )}
            </>
          ))}
        <p role="status">{busy ? "Processing…" : message}</p>
      </dialog>
    </>
  );
}
