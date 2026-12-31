import { useEffect, useState } from "react";
import { httpsCallable } from "firebase/functions";
import { functions } from "../lib/firebase";
import { Alert, Spinner } from "../components/ui";

type Account = {
  uid: string; name: string | null; email: string | null; verified: boolean;
  disabled: boolean; created: string; signedIn: string | null;
};
type Directory = {
  rows: Account[]; next: string | null;
  stats: { count: number; week: number; month: number; asOf: number };
};
const fetchPage = httpsCallable<{ cursor?: string }, Directory>(functions, "adminAccounts");

export default function AdminPage() {
  const [history, setHistory] = useState<string[]>([]);
  const [data, setData] = useState<Directory>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    setFailed(false);
    setData(undefined);
    const cursor = history[history.length - 1];
    fetchPage(cursor ? { cursor } : {}).then(response => {
      if (live) setData(response.data);
    }).catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [history]);

  if (failed) return <><Alert tone="error">Directory unavailable. Check admin access and connection.</Alert>
    <button className="btn btn-secondary" onClick={() => setHistory([])}>Retry from first page</button></>;
  if (!data) return <Spinner label="Loading accounts…" />;
  const { stats, rows, next } = data;
  return <section className="directory">
    <h1>Account activity</h1>
    <p className="muted">Unique accounts by last sign-in · {new Date(stats.asOf).toLocaleString()}</p>
    <div className="admin-stats">
      {([["Registered", stats.count], ["Signed in · 7 days", stats.week], ["Signed in · 30 days", stats.month]] as const)
        .map(([label, value]) => <div className="card panel" key={label}>{label}<strong>{value.toLocaleString()}</strong></div>)}
    </div>
    <div className="card account-list" tabIndex={0} role="region" aria-label="Registered accounts">
      <table><thead><tr><th>Account</th><th>Email</th><th>Joined</th><th>Last sign-in</th><th>Status</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.uid}>
          <td>{row.name || "Unnamed"}<small>{row.uid}</small></td>
          <td>{row.email || "—"}{row.email && <small>{row.verified ? "Verified" : "Unverified"}</small>}</td>
          <td>{new Date(row.created).toLocaleDateString()}</td>
          <td>{row.signedIn ? new Date(row.signedIn).toLocaleString() : "Never"}</td>
          <td>{row.disabled ? "Disabled" : "Enabled"}</td>
        </tr>)}</tbody>
      </table>
      {!rows.length && <p>No accounts on this page.</p>}
    </div>
    <div className="admin-nav">
      <button className="btn btn-secondary" disabled={!history.length} onClick={() => setHistory(history.slice(0,-1))}>Previous</button>
      Page {history.length + 1}
      <button className="btn btn-secondary" disabled={!next} onClick={() => next && setHistory([...history,next])}>Next</button>
    </div>
  </section>;
}
