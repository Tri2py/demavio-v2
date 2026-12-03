"use client";
import { useTranslation } from "@/components/Preferences";

import { useState } from "react";
import { post } from "./api";
import Link from "next/link";
export function WhatsApp({
  projectId,
  projectName = "",
  available = true,
}: {
  projectId?: number;
  projectName?: string;
  available?: boolean;
}) {
  const tr = useTranslation();
  const [url, setUrl] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState(
    () =>
      tr("أرغب بالاستفسار عن المشروع") +
      (projectName ? ": " + projectName : ""),
  );
  if (!available)
    return (
      <p className="status-note">
        {tr("واتساب غير مفعّل حاليًا.")}{" "}
        <Link href={projectId ? `/contact/?project=${projectId}` : "/contact/"}>
          {tr("استخدم نموذج التواصل")}
        </Link>
      </p>
    );
  return (
    <div>
      <label>
        {tr("رسالتك المختصرة لواتساب")}
        <textarea
          value={summary}
          maxLength={280}
          rows={3}
          onChange={(e) => {
            setSummary(e.target.value);
            setUrl("");
          }}
        />
      </label>
      {url ? (
        <a
          className="button secondary"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {tr("افتح واتساب في تبويب جديد")}
        </a>
      ) : (
        <button
          type="button"
          className="button secondary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            try {
              const r = await post("whatsapp/open", {
                project_id: projectId,
                summary,
              });
              setUrl(r.url);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {tr("التواصل عبر واتساب")}
        </button>
      )}
      {error && <p role="alert">{tr(error)}</p>}
      <p className="status-note">
        {tr("فتح القناة لا يحفظ طلبًا ولا يؤكد إرسال رسالة.")}
      </p>
    </div>
  );
}
