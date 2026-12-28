"use client";

// The contact tool: the contact-message capability on /contact/. The form is
// the page's eye-lander — it sits above every word of explanation, under the
// page's one-line title. Every input opens filled with the spec's first
// acceptance sample so the opening example runs on the first click; a visitor
// edits any of them before sending. It posts to the site's own Worker
// (/api/_site/contact), which stores the message in D1; only a stored row
// counts as sent, and the status line says so. Every word it writes comes
// from lib/ui-strings.ts by key.
import { useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

type Status = {
  kind: "idle" | "working" | "success" | "error";
  text: string;
  field?: "name" | "email" | "message";
};

export function ContactForm({ t, path }: { t: UiStrings; path: string }) {
  const [name, setName] = useState("Ada");
  const [email, setEmail] = useState("ada@example.com");
  const [message, setMessage] = useState("My saved scan history is missing.");
  const [status, setStatus] = useState<Status | null>(null);
  const sending = status?.kind === "working";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setStatus({ kind: "error", text: t.contactErrorName, field: "name" });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setStatus({ kind: "error", text: t.contactErrorEmail, field: "email" });
      return;
    }
    if (!message.trim()) {
      setStatus({ kind: "error", text: t.contactErrorMessage, field: "message" });
      return;
    }
    setStatus({ kind: "working", text: t.contactStatusSending });
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path,
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { stored?: boolean; error?: string }
        | null;
      // Only a stored row (the Worker answers stored:true after the D1 insert
      // commits) counts as sent. Anything else — HTTP error, or a 200 without
      // stored:true — is undelivered: the status says so honestly and the
      // message stays in the fields for a retry.
      if (!response.ok || data?.stored !== true) throw new Error(data?.error ?? "not_stored");
      setStatus({
        kind: "success",
        text: t.contactSent.replace("{email}", email.trim()),
      });
      setName("");
      setEmail("");
      setMessage("");
    } catch (error) {
      const reason = (error as Error)?.message ?? "";
      setStatus({
        kind: "error",
        text: reason.includes("storage_unavailable")
          ? t.contactStorageError
          : t.contactErrorSend,
      });
    }
  }

  const state = status?.kind === "working" ? "working" : (status?.kind ?? "idle");

  return (
    <form
      id="contact-form"
      className="ss-tool ss-form-card"
      data-shipsite-contact
      data-capability="contact-message"
      data-operation="tool-spec"
      data-state={state}
      aria-label={t.contactFormLabel}
      onSubmit={submit}
      noValidate
    >
      <label htmlFor="contact-name">{t.contactName}</label>
      <input
        id="contact-name"
        name="name"
        type="text"
        data-tool-input="name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={200}
        autoComplete="name"
        aria-invalid={status?.field === "name" || undefined}
      />
      <label htmlFor="contact-email">{t.contactEmail}</label>
      <input
        id="contact-email"
        name="email"
        type="email"
        data-tool-input="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        maxLength={320}
        autoComplete="email"
        aria-invalid={status?.field === "email" || undefined}
      />
      <label htmlFor="contact-message">{t.contactMessage}</label>
      <textarea
        id="contact-message"
        name="message"
        data-tool-input="message"
        className="ss-textarea"
        rows={6}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        maxLength={5000}
        placeholder={t.contactMessagePlaceholder}
        aria-invalid={status?.field === "message" || undefined}
      />
      <div className="ss-form-actions capability-actions">
        <button
          type="submit"
          className="ss-primary primary"
          data-jtbd-action="send-message"
          aria-busy={sending || undefined}
        >
          {sending ? t.contactSending : t.contactSend}
        </button>
      </div>
      <p
        className="ss-form-status"
        data-shipsite-status
        role="status"
        aria-live="polite"
        data-tool-output
        data-kind={status?.kind ?? "idle"}
      >
        {status?.text ?? ""}
      </p>
      <p className="ss-form-privacy">{t.contactPrivacyNote}</p>
    </form>
  );
}
