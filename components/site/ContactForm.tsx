"use client";

// The contact form: topic, the email the reply goes to, the message itself.
// It posts to the site's own Worker (/api/_site/contact), which stores the
// message in D1; the status line reports whether it was stored. Every word it
// writes comes from lib/ui-strings.ts by key.
import { useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

type Topic = { title: string };
type Status = { kind: "sending" | "sent" | "error"; text: string; field?: "topic" | "email" | "message" };

export function ContactForm({ t, topics, path }: { t: UiStrings; topics: Topic[]; path: string }) {
  const [status, setStatus] = useState<Status | null>(null);
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");
  const sending = status?.kind === "sending";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setStatus({ kind: "error", text: t.contactErrorEmail, field: "email" });
      return;
    }
    if (!topic) {
      setStatus({ kind: "error", text: t.contactErrorTopic, field: "topic" });
      return;
    }
    if (!message.trim()) {
      setStatus({ kind: "error", text: t.contactErrorMessage, field: "message" });
      return;
    }
    setStatus({ kind: "sending", text: t.contactStatusSending });
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path,
          email: email.trim(),
          message: message.trim(),
          topic,
        }),
      });
      const data = (await response.json().catch(() => null)) as { stored?: boolean } | null;
      // Only a stored row (the Worker answers stored:true after the D1 insert
      // commits) counts as sent. Anything else — HTTP error, or a 200 without
      // stored:true — is undelivered: the status says so and the message stays
      // in the fields for a retry.
      if (!response.ok || data?.stored !== true) throw new Error("not_stored");
      setStatus({ kind: "sent", text: t.contactSent });
      setEmail("");
      setTopic("");
      setMessage("");
    } catch {
      setStatus({ kind: "error", text: t.contactErrorSend });
    }
  }

  return (
    <form
      className="ss-tool ss-form-card"
      data-shipsite-contact
      aria-label={t.contactFormLabel}
      onSubmit={submit}
      noValidate
    >
      <label htmlFor="contact-topic">{t.contactTopic}</label>
      <select
        id="contact-topic"
        name="topic"
        value={topic}
        onChange={(event) => setTopic(event.target.value)}
        aria-invalid={status?.field === "topic" || undefined}
        required
      >
        <option value="">{t.contactTopic}</option>
        {topics.map((item) => (
          <option key={item.title} value={item.title}>{item.title}</option>
        ))}
      </select>
      <label htmlFor="contact-email">{t.contactEmail}</label>
      <input
        id="contact-email"
        name="email"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        maxLength={320}
        aria-invalid={status?.field === "email" || undefined}
        required
      />
      <label htmlFor="contact-message">{t.contactMessage}</label>
      <textarea
        id="contact-message"
        name="message"
        className="ss-textarea"
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        maxLength={5000}
        placeholder={t.contactMessagePlaceholder}
        aria-invalid={status?.field === "message" || undefined}
        required
      />
      <div className="ss-form-actions">
        <button type="submit" className="ss-primary" aria-busy={sending || undefined}>
          {sending ? t.contactSending : t.contactSend}
        </button>
      </div>
      <p
        data-shipsite-status
        role="status"
        aria-live="polite"
        data-kind={status?.kind ?? ""}
        className="ss-form-status"
      >
        {status?.text ?? ""}
      </p>
    </form>
  );
}
