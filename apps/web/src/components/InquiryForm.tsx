"use client";

import { useState } from "react";

const topics = [
  ["contributing", "I’d like to contribute"],
  ["customer-support", "Customer support"],
  ["moderators", "Community moderation"],
  ["developers", "Software development"],
  ["art", "Art and design"],
  ["languages", "Language contribution"],
  ["product", "I have product feedback"],
  ["partnership", "I’m interested in a partnership"],
  ["other", "Something else"],
] as const;

export default function InquiryForm() {
  const [status, setStatus] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [sending, setSending] = useState(false);

  async function submitInquiry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);
    setSending(true);

    const form = event.currentTarget;
    const values = new FormData(form);
    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.get("name"),
          email: values.get("email"),
          topic: values.get("topic"),
          message: values.get("message"),
        }),
      });
      const result = await response.json() as { delivered?: boolean; error?: string };

      if (!response.ok || result.delivered !== true) {
        throw new Error(result.error ?? "Your message wasn’t sent. Please try again.");
      }

      form.reset();
      setStatus({ kind: "success", message: "Your inquiry was sent. Thank you for reaching out." });
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Your message wasn’t sent. Please try again.",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <form className="inquiry-form" onSubmit={submitInquiry}>
      <label>
        <span>Your name</span>
        <input autoComplete="name" name="name" maxLength={100} required />
      </label>
      <label>
        <span>Email address</span>
        <input autoComplete="email" name="email" type="email" maxLength={254} required />
      </label>
      <label>
        <span>What’s on your mind?</span>
        <select name="topic" defaultValue="contributing">
          {topics.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label>
        <span>Your message</span>
        <textarea name="message" minLength={10} maxLength={3000} rows={4} required />
      </label>
      <button className="button button-blue form-submit" type="submit" disabled={sending}>
        {sending ? "Sending your note…" : "Send your inquiry"} <span aria-hidden="true">↗</span>
      </button>
      <p className="form-note">Your details are only used to reply to this inquiry.</p>
      <div className={`form-status ${status?.kind ?? ""}`} role="status" aria-live="polite">
        {status?.message}
      </div>
    </form>
  );
}
