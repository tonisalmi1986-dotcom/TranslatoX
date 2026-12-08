"use client";

import { useEffect, useState } from "react";
import { COMMUNITY_LANGUAGES } from "@/lib/community-utils";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

type Statistics = {
  registeredUsers: number;
  approvedDiscussionPosts: number;
  approvedPostsByLanguage: Record<string, number>;
};

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function parseStatistics(value: unknown): Statistics | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  if (!isCount(data.registeredUsers) || !isCount(data.approvedDiscussionPosts)
    || !data.approvedPostsByLanguage || typeof data.approvedPostsByLanguage !== "object") return null;
  const byLanguage = data.approvedPostsByLanguage as Record<string, unknown>;
  const normalized: Record<string, number> = {};
  for (const language of COMMUNITY_LANGUAGES) {
    const count = byLanguage[language.code] ?? 0;
    if (!isCount(count)) return null;
    normalized[language.code] = count;
  }
  return {
    registeredUsers: data.registeredUsers,
    approvedDiscussionPosts: data.approvedDiscussionPosts,
    approvedPostsByLanguage: normalized,
  };
}

export default function ProjectStatistics() {
  const supabase = getSupabaseBrowserClient();
  const [stats, setStats] = useState<Statistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    let active = true;
    void supabase.rpc("get_public_project_stats").then(({ data, error: statsError }) => {
      if (!active) return;
      if (statsError) {
        setError(`Live statistics are unavailable: ${statsError.message}`);
      } else {
        const parsed = parseStatistics(data);
        if (parsed) setStats(parsed);
        else setError("The statistics service returned an unexpected response. Check the installed Supabase migration.");
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [supabase]);

  if (!supabase) {
    return <div className="configuration-notice" role="status">
      <strong>Live counts are not configured.</strong>
      <span>No analytics service is configured, so visitors, conversation totals, and translation language rankings are not collected. Add Supabase to show only real registered-account and approved-discussion counts.</span>
    </div>;
  }

  if (loading) return <p className="stats-status" role="status">Loading verified project counts…</p>;
  if (error) return <div className="configuration-notice" role="alert"><strong>Statistics unavailable.</strong><span>{error}</span></div>;
  if (!stats) return <p className="stats-status">No verified statistics are available.</p>;

  return (
    <>
      <section className="stats-grid" aria-label="Verified project statistics">
        <article className="stat-line"><strong>{stats.registeredUsers.toLocaleString()}</strong><span>registered accounts</span></article>
        <article className="stat-line"><strong>{stats.approvedDiscussionPosts.toLocaleString()}</strong><span>approved discussion posts</span></article>
        <article className="stat-line"><strong>Not collected</strong><span>visitors and conversation totals</span></article>
      </section>
      <section className="stats-language-section" aria-labelledby="stats-language-title">
        <h2 id="stats-language-title">Approved discussions by language</h2>
        <p>These are community post counts, not translation or conversation usage.</p>
        <dl className="stats-language-list">
          {COMMUNITY_LANGUAGES.map((language) => (
            <div key={language.code}>
              <dt>{language.name}</dt>
              <dd>{stats.approvedPostsByLanguage[language.code].toLocaleString()}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="stats-integrity-note">
        <h2>Privacy-first metrics</h2>
        <p>TranslatoX does not collect visitor analytics or conversation transcripts for statistics. The counts above come only from persisted account and approved-post records.</p>
      </section>
    </>
  );
}
