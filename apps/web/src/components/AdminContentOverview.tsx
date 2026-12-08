"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { readExactContentCount } from "@/lib/admin-content";
import { COMMUNITY_LANGUAGES } from "@/lib/community-utils";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

type PostStatus = "pending" | "approved" | "rejected";
type StatusFilter = PostStatus | "all";
type AdminPost = {
  id: string;
  language_code: (typeof COMMUNITY_LANGUAGES)[number]["code"];
  author_id: string;
  body: string;
  image_path: string | null;
  voice_path: string | null;
  status: PostStatus;
  created_at: string;
  author: { display_name: string } | null;
};
type OverviewCounts = {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  images: number;
  voiceMessages: number;
  submittedLastSevenDays: number;
  byLanguage: Record<string, number>;
};
type CommunityClient = NonNullable<ReturnType<typeof getSupabaseBrowserClient>>;

const PAGE_SIZE = 25;
const POST_FIELDS = "id,language_code,author_id,body,image_path,voice_path,status,created_at,author:profiles!community_posts_author_id_fkey(display_name)";

function formatStatus(status: PostStatus) {
  return status === "pending" ? "Awaiting review" : status === "approved" ? "Approved" : "Rejected";
}

function AdminContentEntry({ post, supabase }: { post: AdminPost; supabase: CommunityClient }) {
  const [imageUrl, setImageUrl] = useState("");
  const [voiceUrl, setVoiceUrl] = useState("");
  const [loadingMedia, setLoadingMedia] = useState<"image" | "voice" | null>(null);
  const [mediaError, setMediaError] = useState("");

  async function loadMedia(kind: "image" | "voice") {
    const path = kind === "image" ? post.image_path : post.voice_path;
    if (!path) return;
    setLoadingMedia(kind);
    setMediaError("");
    try {
      const { data, error } = await supabase.storage
        .from(kind === "image" ? "community-media" : "community-voice")
        .createSignedUrl(path, 15 * 60);
      if (error) {
        setMediaError(`The submitted ${kind} preview could not be loaded: ${error.message}`);
      } else if (kind === "image") {
        setImageUrl(data.signedUrl);
      } else {
        setVoiceUrl(data.signedUrl);
      }
    } catch (error) {
      setMediaError(error instanceof Error
        ? `The submitted ${kind} preview could not be loaded: ${error.message}`
        : `The submitted ${kind} preview could not be loaded.`);
    } finally {
      setLoadingMedia(null);
    }
  }

  return (
    <article>
      <header>
        <div>
          <strong>{COMMUNITY_LANGUAGES.find((item) => item.code === post.language_code)?.name ?? post.language_code}</strong>
          <span className={`post-status post-status-${post.status}`}>{formatStatus(post.status)}</span>
        </div>
        <time dateTime={post.created_at}>{new Date(post.created_at).toLocaleString()}</time>
      </header>
      <p className="admin-content-body">{post.body}</p>
      {(post.image_path || post.voice_path) && (
        <div className="admin-content-media">
          {post.image_path && (imageUrl
            ? <figure><img src={imageUrl} alt={`User-submitted image attached to this ${post.status} discussion post`} /><figcaption>Private moderator preview. This signed link expires in 15 minutes.</figcaption></figure>
            : <button type="button" className="text-link" disabled={loadingMedia !== null} onClick={() => void loadMedia("image")}>
              {loadingMedia === "image" ? "Loading image…" : "View attached image"}
            </button>)}
          {post.voice_path && (voiceUrl
            ? <div><audio controls preload="none" src={voiceUrl}>Audio playback is not supported by this browser.</audio><p>Private moderator preview. The signed link expires in 15 minutes.</p></div>
            : <button type="button" className="text-link" disabled={loadingMedia !== null} onClick={() => void loadMedia("voice")}>
              {loadingMedia === "voice" ? "Loading voice message…" : "Listen to attached voice message"}
            </button>)}
        </div>
      )}
      {mediaError && <p className="account-error" role="alert">{mediaError}</p>}
      <footer>
        <span>By {post.author?.display_name ?? "Profile unavailable"}</span>
        {post.image_path && <span>Image attached</span>}
        {post.voice_path && <span>Voice message attached</span>}
        <span>Submission {post.id.slice(0, 8)}</span>
      </footer>
    </article>
  );
}

export default function AdminContentOverview() {
  const supabase = getSupabaseBrowserClient();
  const [access, setAccess] = useState<"checking" | "signed-out" | "admin" | "denied" | "failed">("checking");
  const [authError, setAuthError] = useState("");
  const [counts, setCounts] = useState<OverviewCounts | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState("");
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [filteredCount, setFilteredCount] = useState<number | null>(null);
  const [postsLoading, setPostsLoading] = useState(false);
  const [postsError, setPostsError] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [languageFilter, setLanguageFilter] = useState<"all" | (typeof COMMUNITY_LANGUAGES)[number]["code"]>("all");
  const [page, setPage] = useState(0);

  useEffect(() => {
    if (!supabase) {
      setAccess("failed");
      setAuthError("The community database is not configured.");
      return;
    }

    const client = supabase;
    let active = true;
    async function authorize(nextUser: User | null) {
      if (!active) return;
      setAuthError("");
      if (!nextUser) {
        setAccess("signed-out");
        return;
      }

      setAccess("checking");
      try {
        const { data, error } = await client
          .from("user_roles")
          .select("role")
          .eq("user_id", nextUser.id);
        if (!active) return;
        if (error) {
          setAuthError(`Administrator access could not be verified: ${error.message}`);
          setAccess("failed");
          return;
        }
        setAccess(data?.some((role) => role.role === "admin") ? "admin" : "denied");
      } catch (error) {
        if (!active) return;
        setAuthError(error instanceof Error
          ? `Administrator access could not be verified: ${error.message}`
          : "Administrator access could not be verified because the database request failed.");
        setAccess("failed");
      }
    }

    void client.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setAuthError(`Sign-in status could not be checked: ${error.message}`);
        setAccess("failed");
        return;
      }
      void authorize(data.session?.user ?? null);
    }).catch((error: unknown) => {
      if (!active) return;
      setAuthError(error instanceof Error
        ? `Sign-in status could not be checked: ${error.message}`
        : "Sign-in status could not be checked because the auth request failed.");
      setAccess("failed");
    });
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      setAccess("checking");
      window.setTimeout(() => void authorize(session?.user ?? null), 0);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const loadSummary = useCallback(async () => {
    if (!supabase || access !== "admin") return;
    setSummaryLoading(true);
    setSummaryError("");

    try {
      const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const [
        totalResult,
        pendingResult,
        approvedResult,
        rejectedResult,
        imagesResult,
        voiceResult,
        recentResult,
        ...languageResults
      ] = await Promise.all([
        supabase.from("community_posts").select("id", { count: "exact", head: true }),
        supabase.from("community_posts").select("id", { count: "exact", head: true }).eq("status", "pending"),
        supabase.from("community_posts").select("id", { count: "exact", head: true }).eq("status", "approved"),
        supabase.from("community_posts").select("id", { count: "exact", head: true }).eq("status", "rejected"),
        supabase.from("community_posts").select("id", { count: "exact", head: true }).not("image_path", "is", null),
        supabase.from("community_posts").select("id", { count: "exact", head: true }).not("voice_path", "is", null),
        supabase.from("community_posts").select("id", { count: "exact", head: true }).gte("created_at", since),
        ...COMMUNITY_LANGUAGES.map((language) =>
          supabase.from("community_posts").select("id", { count: "exact", head: true }).eq("language_code", language.code)),
      ]);

      const byLanguage: Record<string, number> = {};
      COMMUNITY_LANGUAGES.forEach((language, index) => {
        const result = languageResults[index];
        byLanguage[language.code] = readExactContentCount(`${language.name} content count`, result.count, result.error);
      });

      setCounts({
        total: readExactContentCount("Total content count", totalResult.count, totalResult.error),
        pending: readExactContentCount("Pending content count", pendingResult.count, pendingResult.error),
        approved: readExactContentCount("Approved content count", approvedResult.count, approvedResult.error),
        rejected: readExactContentCount("Rejected content count", rejectedResult.count, rejectedResult.error),
        images: readExactContentCount("Image attachment count", imagesResult.count, imagesResult.error),
        voiceMessages: readExactContentCount("Voice attachment count", voiceResult.count, voiceResult.error),
        submittedLastSevenDays: readExactContentCount("Recent content count", recentResult.count, recentResult.error),
        byLanguage,
      });
    } catch (error) {
      setSummaryError(error instanceof Error ? error.message : "Content counts could not be loaded.");
      setCounts(null);
    } finally {
      setSummaryLoading(false);
    }
  }, [access, supabase]);

  const loadPosts = useCallback(async () => {
    if (!supabase || access !== "admin") return;
    setPostsLoading(true);
    setPostsError("");
    let query = supabase
      .from("community_posts")
      .select(POST_FIELDS, { count: "exact" })
      .order("created_at", { ascending: false })
      .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
    if (statusFilter !== "all") query = query.eq("status", statusFilter);
    if (languageFilter !== "all") query = query.eq("language_code", languageFilter);

    try {
      const { data, count, error } = await query.returns<AdminPost[]>();
      if (error) {
        setPosts([]);
        setFilteredCount(null);
        setPostsError(`Content inventory could not be loaded: ${error.message}`);
      } else if (count === null) {
        setPosts(data ?? []);
        setFilteredCount(null);
        setPostsError("Entries loaded, but the database did not return an exact result count. Pagination is unavailable.");
      } else {
        setPosts(data ?? []);
        setFilteredCount(count);
      }
    } catch (error) {
      setPosts([]);
      setFilteredCount(null);
      setPostsError(error instanceof Error
        ? `Content inventory could not be loaded: ${error.message}`
        : "Content inventory could not be loaded because the database request failed.");
    } finally {
      setPostsLoading(false);
    }
  }, [access, languageFilter, page, statusFilter, supabase]);

  useEffect(() => {
    if (access === "admin") void loadSummary();
  }, [access, loadSummary]);

  useEffect(() => {
    if (access === "admin") void loadPosts();
  }, [access, loadPosts]);

  function changeStatus(value: string) {
    if (value !== "all" && value !== "pending" && value !== "approved" && value !== "rejected") return;
    setPage(0);
    setStatusFilter(value);
  }

  function changeLanguage(value: string) {
    if (value !== "all" && !COMMUNITY_LANGUAGES.some((language) => language.code === value)) return;
    setPage(0);
    setLanguageFilter(value as typeof languageFilter);
  }

  if (!supabase) {
    return <div className="configuration-notice" role="status"><strong>Admin content is unavailable.</strong><span>Configure Supabase before this private inventory can load.</span></div>;
  }
  if (access === "checking") return <p className="stats-status" role="status">Verifying administrator access…</p>;
  if (access === "signed-out") {
    return <div className="configuration-notice"><strong>Sign in to continue.</strong><span>This page is only available to authorized community administrators.</span><a className="text-link" href="/account">Sign in ↗</a></div>;
  }
  if (access === "denied") {
    return <div className="configuration-notice" role="status"><strong>Administrator access required.</strong><span>No content inventory was requested. If you should have access, ask an existing administrator to assign your role.</span></div>;
  }
  if (access === "failed") {
    return <div className="configuration-notice" role="alert"><strong>Access could not be verified.</strong><span>{authError}</span></div>;
  }

  const pageCount = filteredCount === null ? 0 : Math.ceil(filteredCount / PAGE_SIZE);
  return (
    <section className="admin-content-overview" aria-label="Community content inventory">
      <div className="admin-content-toolbar">
        <p>Counts and entries are queried from persisted community posts. Draft phrase lists and listening transcripts are kept on individual devices and are not included.</p>
        <button type="button" className="button button-outline" disabled={summaryLoading || postsLoading} onClick={() => {
          void loadSummary();
          void loadPosts();
        }}>
          {summaryLoading || postsLoading ? "Refreshing…" : "Refresh inventory"}
        </button>
      </div>

      {summaryError && <p className="account-error" role="alert">{summaryError}</p>}
      <section className="admin-inventory-summary" aria-label="Persisted content counts">
        <dl>
          <div><dt>All submissions</dt><dd>{summaryLoading && !counts ? "Loading…" : counts?.total.toLocaleString() ?? "Unavailable"}</dd></div>
          <div><dt>Awaiting review</dt><dd>{counts?.pending.toLocaleString() ?? (summaryLoading ? "Loading…" : "Unavailable")}</dd></div>
          <div><dt>Approved</dt><dd>{counts?.approved.toLocaleString() ?? (summaryLoading ? "Loading…" : "Unavailable")}</dd></div>
          <div><dt>Rejected</dt><dd>{counts?.rejected.toLocaleString() ?? (summaryLoading ? "Loading…" : "Unavailable")}</dd></div>
          <div><dt>Submitted in last 7 days</dt><dd>{counts?.submittedLastSevenDays.toLocaleString() ?? (summaryLoading ? "Loading…" : "Unavailable")}</dd></div>
          <div><dt>Posts with images</dt><dd>{counts?.images.toLocaleString() ?? (summaryLoading ? "Loading…" : "Unavailable")}</dd></div>
          <div><dt>Posts with voice clips</dt><dd>{counts?.voiceMessages.toLocaleString() ?? (summaryLoading ? "Loading…" : "Unavailable")}</dd></div>
        </dl>
        <div className="admin-language-counts">
          <h2>Submissions by language</h2>
          {counts ? (
            <dl>{COMMUNITY_LANGUAGES.map((language) => (
              <div key={language.code}><dt>{language.name}</dt><dd>{counts.byLanguage[language.code].toLocaleString()}</dd></div>
            ))}</dl>
          ) : <p>{summaryLoading ? "Loading language totals…" : "Language totals are unavailable until the count query succeeds."}</p>}
        </div>
      </section>

      <section className="admin-content-list" aria-labelledby="admin-content-list-title">
        <header className="admin-content-list-heading">
          <div>
            <h2 id="admin-content-list-title">All submitted content</h2>
            <p>{filteredCount === null ? "Matching submission count unavailable" : `${filteredCount.toLocaleString()} matching submission${filteredCount === 1 ? "" : "s"}`} · newest first · {PAGE_SIZE} per page</p>
          </div>
          <a className="text-link" href="/discussion">Open language boards ↗</a>
        </header>
        <div className="admin-content-filters">
          <label><span>Review status</span><select value={statusFilter} onChange={(event) => changeStatus(event.target.value)}>
            <option value="all">All statuses</option>
            <option value="pending">Awaiting review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select></label>
          <label><span>Language</span><select value={languageFilter} onChange={(event) => changeLanguage(event.target.value)}>
            <option value="all">All languages</option>
            {COMMUNITY_LANGUAGES.map((language) => <option key={language.code} value={language.code}>{language.name}</option>)}
          </select></label>
        </div>
        {postsError && <p className="account-error" role="alert">{postsError}</p>}
        {postsLoading ? <p className="discussion-empty" role="status">Loading the content inventory…</p>
          : posts.length === 0 ? <div className="discussion-empty"><strong>No submissions match these filters.</strong><span>Try another review status or language.</span></div>
            : <ol className="admin-content-entries">
              {posts.map((post) => {
                return (
                  <li key={post.id}>
                    <AdminContentEntry post={post} supabase={supabase} />
                  </li>
                );
              })}
            </ol>}
        {pageCount > 1 && (
          <nav className="admin-pagination" aria-label="Content inventory pages">
            <button type="button" className="button button-outline" disabled={page === 0 || postsLoading} onClick={() => setPage((current) => Math.max(0, current - 1))}>Previous</button>
            <span>Page {page + 1} of {pageCount}</span>
            <button type="button" className="button button-outline" disabled={page + 1 >= pageCount || postsLoading} onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}>Next</button>
          </nav>
        )}
      </section>
    </section>
  );
}
