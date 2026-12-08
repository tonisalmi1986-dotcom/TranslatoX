"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

type ReportNotification = {
  id: string;
  post_status: "approved" | "rejected";
  created_at: string;
  read_at: string | null;
};

function parseReportNotification(value: unknown): ReportNotification | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string"
    || (row.post_status !== "approved" && row.post_status !== "rejected")
    || typeof row.created_at !== "string"
    || (row.read_at !== null && typeof row.read_at !== "string")) return null;
  return {
    id: row.id,
    post_status: row.post_status,
    created_at: row.created_at,
    read_at: row.read_at,
  };
}

export default function ReportUpdatePreferences({ user }: { user: User }) {
  const supabase = getSupabaseBrowserClient();
  const [enabled, setEnabled] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [notifications, setNotifications] = useState<ReportNotification[]>([]);
  const [realtimeStatus, setRealtimeStatus] = useState<"connecting" | "connected" | "unavailable">("connecting");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refreshNotifications = useCallback(async () => {
    if (!supabase || !enabled) return;
    const { data, error: loadError } = await supabase
      .from("user_notifications")
      .select("id,post_status,created_at,read_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30)
      .returns<ReportNotification[]>();
    if (loadError) {
      setError(`Your report updates could not be loaded: ${loadError.message}`);
      return;
    }
    setError("");
    setNotifications((current) => {
      const byId = new Map(current.map((notification) => [notification.id, notification]));
      for (const notification of data ?? []) byId.set(notification.id, notification);
      return [...byId.values()]
        .sort((left, right) => right.created_at.localeCompare(left.created_at))
        .slice(0, 30);
    });
  }, [enabled, supabase, user.id]);

  useEffect(() => {
    if (!supabase) {
      setLoaded(true);
      return;
    }
    let active = true;
    void supabase.from("report_notification_preferences").select("report_updates").eq("user_id", user.id).maybeSingle()
      .then(({ data, error: preferenceError }) => {
        if (!active) return;
        if (preferenceError) setError(`Notification preference could not be loaded: ${preferenceError.message}`);
        else setEnabled(data?.report_updates ?? false);
        setLoaded(true);
      });
    return () => { active = false; };
  }, [supabase, user.id]);

  useEffect(() => {
    if (!enabled) {
      setNotifications([]);
      setRealtimeStatus("connecting");
      return;
    }
    if (!supabase) {
      setRealtimeStatus("unavailable");
      return;
    }

    let active = true;
    const channel = supabase
      .channel(`report-updates:${user.id}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "user_notifications",
        filter: `user_id=eq.${user.id}`,
      }, (payload) => {
        if (!active) return;
        const notification = parseReportNotification(payload.new);
        if (!notification) {
          setError("A live report update could not be read. Reload the page to refresh your inbox.");
          return;
        }
        setNotifications((current) => [
          notification,
          ...current.filter((item) => item.id !== notification.id),
        ].sort((left, right) => right.created_at.localeCompare(left.created_at)).slice(0, 30));
      })
      .subscribe((status) => {
        if (!active) return;
        if (status === "SUBSCRIBED") {
          setRealtimeStatus("connected");
          void refreshNotifications();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setRealtimeStatus("unavailable");
          setError("Live report updates are unavailable. Check that Supabase Realtime is enabled for this inbox, then reload to retry.");
        } else if (status === "CLOSED") {
          setRealtimeStatus("unavailable");
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [enabled, refreshNotifications, supabase, user.id]);

  async function savePreference(next: boolean) {
    if (!supabase) return;
    setError("");
    setNotice("");
    const { error: saveError } = await supabase.from("report_notification_preferences").upsert(
      { user_id: user.id, report_updates: next },
      { onConflict: "user_id" },
    );
    if (saveError) {
      setError(`Notification preference could not be saved: ${saveError.message}`);
      return;
    }
    setEnabled(next);
    setNotice(next ? "You’ll see in-app updates only for reports you submitted." : "Report status notifications are off.");
  }

  async function updateNotification(notification: ReportNotification, remove: boolean) {
    if (!supabase) return;
    setError("");
    const request = remove
      ? supabase.from("user_notifications").delete().eq("id", notification.id).eq("user_id", user.id)
      : supabase.from("user_notifications").update({ read_at: new Date().toISOString() }).eq("id", notification.id).eq("user_id", user.id);
    const { error: updateError } = await request;
    if (updateError) {
      setError(`Notification could not be ${remove ? "deleted" : "marked read"}: ${updateError.message}`);
      return;
    }
    setNotifications((current) => remove
      ? current.filter((item) => item.id !== notification.id)
      : current.map((item) => item.id === notification.id ? { ...item, read_at: new Date().toISOString() } : item));
  }

  return (
    <section className="report-notifications" aria-labelledby="report-notifications-title">
      <h3 id="report-notifications-title">Updates about reports you submit</h3>
      <p>Optional in-app notices appear only when an admin reviews content you personally reported. No push or email notifications are sent.</p>
      {loaded && (
        <label className="notification-preference">
          <input type="checkbox" checked={enabled} onChange={(event) => void savePreference(event.target.checked)} />
          <span>Notify me about my report reviews</span>
        </label>
      )}
      {error && <p className="account-error" role="alert">{error}</p>}
      {notice && <p className="account-message" role="status">{notice}</p>}
      {enabled && (
        <>
          <p className="notification-connection" role="status">
            {realtimeStatus === "connected" ? "Live report updates connected." : realtimeStatus === "connecting" ? "Connecting to live report updates…" : "Live updates unavailable; reload to retry."}
          </p>
          <div className="notification-list" aria-live="polite">
            {notifications.length === 0 ? <p>No report reviews yet.</p> : notifications.map((notification) => (
              <article key={notification.id} className={notification.read_at ? "notification-item notification-read" : "notification-item"}>
                <p>Your report was reviewed. The reported post is now <strong>{notification.post_status}</strong>.</p>
                <time dateTime={notification.created_at}>{new Date(notification.created_at).toLocaleString()}</time>
                <a href="/discussion">Open language discussions</a>
                <div>
                  {!notification.read_at && <button type="button" onClick={() => void updateNotification(notification, false)}>Mark read</button>}
                  <button type="button" onClick={() => void updateNotification(notification, true)}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
