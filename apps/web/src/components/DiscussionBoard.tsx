"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import {
  COMMUNITY_LANGUAGES,
  MAX_COMMUNITY_VOICE_SECONDS,
  validateCommunityImage,
  validateCommunityVoice,
} from "@/lib/community-utils";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

type PostStatus = "pending" | "approved" | "rejected";
type CommunityPost = {
  id: string;
  language_code: "en" | "no" | "fi";
  author_id: string;
  body: string;
  image_path: string | null;
  voice_path: string | null;
  status: PostStatus;
  created_at: string;
  author: { display_name: string } | null;
  voice: { storage_path: string; expires_at: string } | null;
  imageUrl?: string;
  voiceUrl?: string;
};

export default function DiscussionBoard() {
  const supabase = getSupabaseBrowserClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingChunksRef = useRef<BlobPart[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [language, setLanguage] = useState<(typeof COMMUNITY_LANGUAGES)[number]["code"]>("en");
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [body, setBody] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [voiceBlob, setVoiceBlob] = useState<Blob | null>(null);
  const [voicePreviewUrl, setVoicePreviewUrl] = useState("");
  const [voiceConsent, setVoiceConsent] = useState(false);
  const [voiceRecording, setVoiceRecording] = useState(false);
  const [voiceSeconds, setVoiceSeconds] = useState(0);
  const [voiceSharingEnabled, setVoiceSharingEnabled] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [reportingPost, setReportingPost] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("");

  useEffect(() => {
    if (!voiceBlob) {
      setVoicePreviewUrl("");
      return;
    }
    const url = URL.createObjectURL(voiceBlob);
    setVoicePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [voiceBlob]);

  useEffect(() => () => {
    if (recordingTimerRef.current !== null) window.clearInterval(recordingTimerRef.current);
    if (recorderRef.current) {
      recorderRef.current.ondataavailable = null;
      recorderRef.current.onstop = null;
      recorderRef.current.onerror = null;
    }
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    function stopOnBackground() {
      if (document.hidden && recorderRef.current?.state === "recording") {
        stopVoiceRecording();
        setMessage("Recording stopped because the page left the foreground.");
      }
    }
    document.addEventListener("visibilitychange", stopOnBackground);
    return () => document.removeEventListener("visibilitychange", stopOnBackground);
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    let active = true;
    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError(`Could not read sign-in status: ${sessionError.message}`);
      setUser(data.session?.user ?? null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setIsAdmin(false);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const loadBoard = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setError("");

    const { data, error: postsError } = await supabase
      .from("community_posts")
      .select("id,language_code,author_id,body,image_path,voice_path,status,created_at,author:profiles!community_posts_author_id_fkey(display_name),voice:community_voice_messages(storage_path,expires_at)")
      .eq("language_code", language)
      .order("created_at", { ascending: false })
      .limit(100)
      .returns<CommunityPost[]>();
    if (postsError) {
      setError(`Discussion posts could not be loaded: ${postsError.message}`);
      setPosts([]);
      setLoading(false);
      return;
    }

    const withImages = await Promise.all((data ?? []).map(async (post) => {
      if (!post.image_path) return post;
      const { data: signedImage, error: imageError } = await supabase.storage
        .from("community-media")
        .createSignedUrl(post.image_path, 15 * 60);
      if (imageError) {
        setError(`A discussion image could not be displayed: ${imageError.message}`);
        return post;
      }
      return { ...post, imageUrl: signedImage.signedUrl };
    }));
    setPosts(withImages);
    setLoading(false);
  }, [language, supabase, user]);

  useEffect(() => {
    if (!supabase) return;
    void loadBoard();
  }, [loadBoard, supabase]);

  useEffect(() => {
    if (!supabase || !user) {
      setIsAdmin(false);
      return;
    }
    let active = true;
    void supabase.from("user_roles").select("role").eq("user_id", user.id)
      .then(({ data, error: roleError }) => {
        if (!active) return;
        if (roleError) {
          setError(`Moderator permissions could not be checked: ${roleError.message}`);
          return;
        }
        setIsAdmin(data?.some((role) => role.role === "admin") ?? false);
      });
    return () => { active = false; };
  }, [supabase, user]);

  useEffect(() => {
    if (!supabase) return;
    void supabase.from("community_settings").select("voice_sharing_enabled").eq("singleton", true).maybeSingle()
      .then(({ data, error: settingsError }) => {
        if (settingsError) {
          setError(`Community settings could not be loaded: ${settingsError.message}`);
          return;
        }
        if (data) setVoiceSharingEnabled(data.voice_sharing_enabled);
      });
  }, [supabase]);

  async function startVoiceRecording() {
    if (!voiceConsent) {
      setError("Confirm that everyone whose voice is recorded has agreed before starting.");
      return;
    }
    if (!voiceSharingEnabled) {
      setError("Voice sharing is not enabled by this community’s administrator.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("This browser does not support voice recording. No recording was started.");
      return;
    }

    setError("");
    setMessage("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const supportedTypes = ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg"];
      const mimeType = supportedTypes.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recorderRef.current = recorder;
      recordingChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size) recordingChunksRef.current.push(event.data);
      };
      recorder.onerror = () => setError("Voice recording failed. Stop, discard the clip, and try again.");
      recorder.onstop = () => {
        const recording = new Blob(recordingChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const validationMessage = validateCommunityVoice(recording);
        if (validationMessage) {
          setVoiceBlob(null);
          setError(validationMessage);
        } else {
          setVoiceBlob(recording);
        }
        setVoiceRecording(false);
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        recorderRef.current = null;
        if (recordingTimerRef.current !== null) window.clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      };
      recorder.start();
      setVoiceBlob(null);
      setVoiceSeconds(0);
      setVoiceRecording(true);
      recordingTimerRef.current = window.setInterval(() => {
        setVoiceSeconds((seconds) => {
          if (seconds >= MAX_COMMUNITY_VOICE_SECONDS - 1) {
            if (recorder.state === "recording") recorder.stop();
            return MAX_COMMUNITY_VOICE_SECONDS;
          }
          return seconds + 1;
        });
      }, 1000);
    } catch (recordingError) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setError(recordingError instanceof Error
        ? `Microphone access or recording failed: ${recordingError.message}`
        : "Microphone access or recording failed.");
    }
  }

  function stopVoiceRecording() {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }

  async function loadVoice(post: CommunityPost) {
    if (!supabase || !post.voice_path) return;
    setError("");
    const { data, error: voiceError } = await supabase.storage
      .from("community-voice")
      .createSignedUrl(post.voice_path, 15 * 60);
    if (voiceError) {
      setError(`Voice message could not be loaded: ${voiceError.message}`);
      return;
    }
    setPosts((current) => current.map((item) => item.id === post.id ? { ...item, voiceUrl: data.signedUrl } : item));
  }

  async function deleteVoice(post: CommunityPost) {
    if (!supabase || !user || !post.voice_path || !post.voice) return;
    if (!window.confirm("Delete this voice message now? The text post will remain.")) return;
    setBusy(true);
    setError("");
    const { error: storageError } = await supabase.storage.from("community-voice").remove([post.voice_path]);
    if (storageError) {
      setError(`Voice file could not be deleted; its retention cleanup remains scheduled: ${storageError.message}`);
      setBusy(false);
      return;
    }
    const { data, error: removeError } = await supabase.rpc("remove_my_voice_message", { p_post_id: post.id });
    if (removeError || !data) {
      setError(removeError
        ? `Voice file was removed, but its post metadata could not be updated: ${removeError.message}`
        : "Voice file was removed, but its post metadata could not be found.");
      setBusy(false);
      return;
    }
    setMessage("Voice message deleted. The text post remains.");
    await loadBoard();
    setBusy(false);
  }

  async function submitPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !user) return;
    if (voiceBlob && !voiceConsent) {
      setError("Confirm that everyone whose voice is recorded has agreed before submitting the clip.");
      return;
    }
    if (voiceBlob) {
      const validationMessage = validateCommunityVoice(voiceBlob);
      if (validationMessage) {
        setError(validationMessage);
        return;
      }
    }
    const cleanedBody = body.trim();
    if (!cleanedBody || cleanedBody.length > 3000) {
      setError("Write between 1 and 3,000 characters before submitting.");
      return;
    }
    if (image) {
      const validationMessage = validateCommunityImage(image);
      if (validationMessage) {
        setError(validationMessage);
        return;
      }
    }

    setBusy(true);
    setError("");
    setMessage("");
    let imagePath: string | null = null;
    let voicePath: string | null = null;
    let postId: string | null = null;
    let voiceRowCreated = false;
    let voiceFileUploaded = false;
    try {
      if (image) {
        const extension = image.type === "image/jpeg" ? "jpg" : image.type.slice("image/".length);
        imagePath = `${user.id}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage.from("community-media").upload(imagePath, image, {
          contentType: image.type,
          cacheControl: "3600",
          upsert: false,
        });
        if (uploadError) throw new Error(`Image upload failed: ${uploadError.message}`);
      }

      const voiceMime = voiceBlob?.type.split(";")[0] ?? "";
      const extension = voiceMime === "audio/mp4" ? "mp4"
        : voiceMime === "audio/aac" ? "aac"
          : voiceMime === "audio/wav" ? "wav"
            : voiceMime === "audio/ogg" ? "ogg" : "webm";
      if (voiceBlob) voicePath = `${user.id}/${crypto.randomUUID()}.${extension}`;

      const { data: insertedPost, error: insertError } = await supabase.from("community_posts").insert({
        language_code: language,
        author_id: user.id,
        body: cleanedBody,
        image_path: imagePath,
        voice_path: voicePath,
        status: "pending",
      }).select("id").single();
      if (insertError) {
        throw new Error(`Post submission failed: ${insertError.message}`);
      }
      postId = insertedPost.id;
      if (voicePath && voiceBlob) {
        const { error: metadataError } = await supabase.from("community_voice_messages").insert({
          post_id: postId,
          owner_id: user.id,
          storage_path: voicePath,
        });
        if (metadataError) throw new Error(`Voice message could not be prepared for safe retention: ${metadataError.message}`);
        voiceRowCreated = true;
        const { error: voiceUploadError } = await supabase.storage.from("community-voice").upload(voicePath, voiceBlob, {
          contentType: voiceMime || "audio/webm",
          cacheControl: "3600",
          upsert: false,
        });
        if (voiceUploadError) throw new Error(`Voice upload failed: ${voiceUploadError.message}`);
        voiceFileUploaded = true;
      }
      setBody("");
      setImage(null);
      setVoiceBlob(null);
      setVoiceConsent(false);
      if (fileInput.current) fileInput.current.value = "";
      setMessage("Submitted for moderator review. Your post is not public until approved.");
      await loadBoard();
    } catch (submitError) {
      const cleanupErrors: string[] = [];
      if (voiceFileUploaded && voicePath) {
        const { error: removeError } = await supabase.storage.from("community-voice").remove([voicePath]);
        if (removeError) cleanupErrors.push(`voice file: ${removeError.message}`);
      }
      if (voiceRowCreated && postId) {
        const { error: removeMetadataError } = await supabase.rpc("remove_my_voice_message", { p_post_id: postId });
        if (removeMetadataError) cleanupErrors.push(`voice metadata: ${removeMetadataError.message}`);
      }
      if (postId && (!voiceRowCreated || cleanupErrors.length === 0)) {
        const { error: removePostError } = await supabase.from("community_posts").delete().eq("id", postId);
        if (removePostError) cleanupErrors.push(`pending post: ${removePostError.message}`);
      }
      if (imagePath && (!postId || cleanupErrors.length === 0)) {
        const { error: removeImageError } = await supabase.storage.from("community-media").remove([imagePath]);
        if (removeImageError) cleanupErrors.push(`image file: ${removeImageError.message}`);
      }
      const originalError = submitError instanceof Error ? submitError.message : "The post could not be submitted.";
      setError(cleanupErrors.length
        ? `${originalError} Cleanup needs attention (${cleanupErrors.join("; ")}).`
        : originalError);
    } finally {
      setBusy(false);
    }
  }

  async function reportPost(event: FormEvent<HTMLFormElement>, postId: string) {
    event.preventDefault();
    if (!supabase || !user) return;
    const reason = reportReason.trim();
    if (reason.length < 3 || reason.length > 500) {
      setError("Explain the concern in 3 to 500 characters.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: reportError } = await supabase.from("community_reports").insert({
      post_id: postId,
      reporter_id: user.id,
      reason,
    });
    if (reportError) setError(`Report could not be submitted: ${reportError.message}`);
    else {
      setReportingPost(null);
      setReportReason("");
      setMessage("Report sent to the moderation team.");
    }
    setBusy(false);
  }

  async function moderatePost(post: CommunityPost, status: "approved" | "rejected") {
    if (!supabase || !isAdmin) return;
    setBusy(true);
    setError("");
    const { error: moderationError } = await supabase.from("community_posts").update({ status }).eq("id", post.id);
    if (moderationError) setError(`Post moderation failed: ${moderationError.message}`);
    else {
      setMessage(status === "approved" ? "Post approved and visible to the community." : "Post rejected and hidden.");
      await loadBoard();
    }
    setBusy(false);
  }

  if (!supabase) {
    return (
      <div className="configuration-notice" role="status">
        <strong>Community service not configured.</strong>
        <span>Configure Supabase, apply the included migration, set up email sign-in and private image storage, and assign a moderator before opening discussions. Posts are not stored by this site until that setup is complete.</span>
      </div>
    );
  }

  return (
    <section className="discussion-board" aria-label="Language discussions">
      <div className="discussion-intro">
        <p>One board for each language. Sign in to contribute; every post and image stays private until an authorized admin approves it.</p>
        <div className="discussion-language-tabs" role="group" aria-label="Choose discussion language">
          {COMMUNITY_LANGUAGES.map((item) => (
            <button type="button" key={item.code} aria-pressed={language === item.code} className={language === item.code ? "discussion-tab discussion-tab-active" : "discussion-tab"} onClick={() => setLanguage(item.code)}>
              {item.name}
            </button>
          ))}
        </div>
      </div>

      {isAdmin && (
        <aside className="moderation-panel" aria-label="Admin moderation controls">
          <div>
            <p className="eyebrow">ADMIN MODERATION</p>
            <h2>Review community content.</h2>
          </div>
          <p className="moderation-unavailable"><strong>Automated moderation is unavailable.</strong> No screening service is configured, so every new post stays pending until an admin reviews it.</p>
          <a className="moderation-overview-link" href="/admin">Open full content inventory <span aria-hidden="true">↗</span></a>
        </aside>
      )}

      {user ? (
        <form className="discussion-compose" onSubmit={(event) => void submitPost(event)}>
          <label>
            <span>Start a {COMMUNITY_LANGUAGES.find((item) => item.code === language)?.name} discussion</span>
            <textarea required maxLength={3000} rows={4} value={body} onChange={(event) => setBody(event.target.value)} placeholder="Share a language question, learning tip, or phrase idea…" />
          </label>
          <label className="discussion-upload">
            <span>Add an optional image (JPG, PNG, WebP · 5 MB max)</span>
            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
              const next = event.target.files?.[0] ?? null;
              if (!next) return;
              const validationMessage = validateCommunityImage(next);
              if (validationMessage) {
                setError(validationMessage);
                event.target.value = "";
                setImage(null);
                return;
              }
              setError("");
              setImage(next);
            }} />
          </label>
          {image && <p className="discussion-image-name">Selected: {image.name}</p>}
          {voiceSharingEnabled ? (
            <fieldset className="voice-share-box">
              <legend>Optional voice message</legend>
              <p>Record only with everyone’s clear consent. The clip stays private until the post is approved, is limited to {MAX_COMMUNITY_VOICE_SECONDS} seconds and 5 MB, and expires within 30 days.</p>
              <label className="notification-preference">
                <input type="checkbox" checked={voiceConsent} onChange={(event) => {
                  setVoiceConsent(event.target.checked);
                  if (!event.target.checked) setVoiceBlob(null);
                }} disabled={voiceRecording || busy} />
                <span>Everyone recorded has agreed to this recording and sharing it with this language board.</span>
              </label>
              {voiceRecording ? (
                <div className="voice-recording-controls">
                  <span className="voice-recording-indicator"><i aria-hidden="true" /> Recording · {voiceSeconds}s / {MAX_COMMUNITY_VOICE_SECONDS}s</span>
                  <button type="button" className="button button-stop" onClick={stopVoiceRecording}>Stop recording</button>
                </div>
              ) : (
                <button type="button" className="button button-outline" disabled={!voiceConsent || busy} onClick={() => void startVoiceRecording()}>
                  {voiceBlob ? "Record again" : "Start recording"}
                </button>
              )}
              {voicePreviewUrl && (
                <div className="voice-preview">
                  <audio controls preload="none" src={voicePreviewUrl}>Audio playback is not supported by this browser.</audio>
                  <button type="button" className="text-link" onClick={() => { setVoiceBlob(null); setVoiceConsent(false); }}>Discard recording</button>
                </div>
              )}
            </fieldset>
          ) : (
            <p className="discussion-image-name">Community voice sharing is disabled until administrators configure and verify the retention cleanup.</p>
          )}
          <button type="submit" className="button button-blue" disabled={busy}>{busy ? "Submitting…" : "Submit for review"}</button>
        </form>
      ) : (
        <div className="discussion-signin">
          <p>Sign in with an email link to create posts, report content, and keep track of your submissions.</p>
          <a className="button button-blue" href="/account">Sign in to contribute <span aria-hidden="true">↗</span></a>
        </div>
      )}

      {error && <p className="account-error" role="alert">{error}</p>}
      {message && <p className="account-message" role="status">{message}</p>}

      <div className="discussion-list-heading">
        <h2>{COMMUNITY_LANGUAGES.find((item) => item.code === language)?.name} board</h2>
        <button type="button" className="text-link" onClick={() => void loadBoard()} disabled={loading}>Refresh list</button>
      </div>
      {loading ? (
        <p className="discussion-empty" role="status">Loading approved discussions…</p>
      ) : posts.length === 0 ? (
        <div className="discussion-empty">
          <strong>No approved discussions yet.</strong>
          <span>Be the first to share a thoughtful language question. New posts appear after moderator review.</span>
        </div>
      ) : (
        <div className="discussion-posts">
          {posts.map((post) => (
            <article className="discussion-post" key={post.id}>
              <header>
                <div>
                  <strong>{post.author?.display_name ?? "Community member"}</strong>
                  <time dateTime={post.created_at}>{new Date(post.created_at).toLocaleDateString()}</time>
                </div>
                {post.status !== "approved" && <span className={`post-status post-status-${post.status}`}>{post.status === "pending" ? "Awaiting review" : "Rejected"}</span>}
              </header>
              <p>{post.body}</p>
              {post.image_path && post.imageUrl && <img className="discussion-image" src={post.imageUrl} alt="Image attached to this approved discussion post" />}
              {post.image_path && !post.imageUrl && <p className="discussion-image-unavailable">Image details unavailable.</p>}
              {post.voice_path && post.voice && (
                <div className="community-voice">
                  {post.voiceUrl
                    ? <audio controls preload="none" src={post.voiceUrl}>Audio playback is not supported by this browser.</audio>
                    : <button type="button" className="text-link" onClick={() => void loadVoice(post)}>Load voice message</button>}
                  <p>Expires by {new Date(post.voice.expires_at).toLocaleDateString()} · audio uses your device’s current output route.</p>
                  {user?.id === post.author_id && (
                    <button type="button" className="text-link" disabled={busy} onClick={() => void deleteVoice(post)}>Delete voice message</button>
                  )}
                </div>
              )}
              {post.status === "approved" && user && post.author_id !== user.id && (
                reportingPost === post.id ? (
                  <form className="report-form" onSubmit={(event) => void reportPost(event, post.id)}>
                    <label>
                      <span>Why are you reporting this post?</span>
                      <textarea required minLength={3} maxLength={500} rows={2} value={reportReason} onChange={(event) => setReportReason(event.target.value)} />
                    </label>
                    <button className="text-link" type="submit" disabled={busy}>Send report</button>
                    <button className="text-link" type="button" onClick={() => setReportingPost(null)}>Cancel</button>
                  </form>
                ) : <button className="report-link" type="button" onClick={() => setReportingPost(post.id)}>Report post</button>
              )}
              {isAdmin && post.status !== "approved" && (
                <div className="moderation-actions">
                  <button type="button" className="button button-blue" disabled={busy} onClick={() => void moderatePost(post, "approved")}>Approve</button>
                  <button type="button" className="button button-stop" disabled={busy} onClick={() => void moderatePost(post, "rejected")}>Reject</button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
