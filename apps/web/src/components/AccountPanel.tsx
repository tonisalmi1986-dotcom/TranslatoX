"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import ReportUpdatePreferences from "./ReportUpdatePreferences";

export default function AccountPanel() {
  const supabase = getSupabaseBrowserClient();
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [nameDraft, setNameDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError(`Could not read sign-in status: ${sessionError.message}`);
      setUser(data.session?.user ?? null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setMessage("");
      setError("");
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  useEffect(() => {
    if (!supabase || !user) {
      setDisplayName("");
      setNameDraft("");
      return;
    }
    let active = true;
    void supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle()
      .then(({ data, error: profileError }) => {
        if (!active) return;
        if (profileError) {
          setError(`Could not load your profile: ${profileError.message}`);
          return;
        }
        const name = data?.display_name ?? "";
        setDisplayName(name);
        setNameDraft(name);
      });
    return () => { active = false; };
  }, [supabase, user]);

  async function requestSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    setMessage("");
    const { error: signInError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/account`,
        data: { display_name: displayName.trim() },
      },
    });
    if (signInError) setError(`Sign-in link could not be sent: ${signInError.message}`);
    else setMessage(`A sign-in link was requested for ${email.trim()}. Check your inbox.`);
    setBusy(false);
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !user) return;
    const cleaned = nameDraft.trim();
    if (!cleaned || cleaned.length > 60) {
      setError("Enter a display name between 1 and 60 characters.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    const { error: saveError } = await supabase.from("profiles")
      .update({ display_name: cleaned })
      .eq("id", user.id);
    if (saveError) setError(`Profile could not be saved: ${saveError.message}`);
    else {
      setDisplayName(cleaned);
      setMessage("Your public display name was saved.");
    }
    setBusy(false);
  }

  async function signOut() {
    if (!supabase) return;
    setBusy(true);
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) setError(`Could not sign out: ${signOutError.message}`);
    setBusy(false);
  }

  return (
    <section className="account-panel" aria-labelledby="account-panel-title">
      <div className="account-panel-heading">
        <p className="eyebrow">YOUR ACCOUNT</p>
        <h2 id="account-panel-title">{user ? "You’re signed in." : "Join with a secure sign-in link."}</h2>
        <p>Accounts are used for language discussions and profile preferences. Location, microphone audio, and conversation transcripts are not part of your profile.</p>
      </div>
      {!supabase ? (
        <div className="configuration-notice" role="status">
          <strong>Account service not configured.</strong>
          <span>Add the public Supabase URL and anonymous key, apply the database migration, and configure email sign-in. No account data is collected until setup is complete.</span>
        </div>
      ) : user ? (
        <div className="account-session">
          <p className="account-email">Signed in as <strong>{user.email ?? "Email unavailable"}</strong></p>
          <form className="account-form" onSubmit={saveProfile}>
            <label>
              <span>Public display name</span>
              <input value={nameDraft} maxLength={60} onChange={(event) => setNameDraft(event.target.value)} />
            </label>
            <button type="submit" className="button button-blue" disabled={busy || nameDraft.trim() === displayName}>
              Save profile
            </button>
          </form>
          <button type="button" className="text-link account-signout" disabled={busy} onClick={() => void signOut()}>Sign out</button>
          <ReportUpdatePreferences user={user} />
        </div>
      ) : (
        <form className="account-form account-signin" onSubmit={(event) => void requestSignIn(event)}>
          <label>
            <span>Email address</span>
            <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label>
            <span>Public display name</span>
            <input required minLength={1} maxLength={60} value={displayName} onChange={(event) => setDisplayName(event.target.value)} />
          </label>
          <button className="button button-blue" type="submit" disabled={busy}>
            {busy ? "Sending…" : "Email me a sign-in link"}
          </button>
          <p className="form-note">The display name is visible beside your published community posts. You can change it later.</p>
        </form>
      )}
      {message && <p className="account-message" role="status">{message}</p>}
      {error && <p className="account-error" role="alert">{error}</p>}
    </section>
  );
}
