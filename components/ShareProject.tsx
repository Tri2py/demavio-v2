"use client";
import { useState } from "react";
import { Icon } from "./Icon";
import { useTranslation } from "./Preferences";
export function ShareProject({ title }: { title: string }) {
  const tr = useTranslation(),
    [message, setMessage] = useState("");
  return (
    <div className="share-project">
      <button
        type="button"
        className="button secondary small"
        onClick={async () => {
          try {
            if (navigator.share)
              await navigator.share({ title, url: location.href });
            else {
              await navigator.clipboard.writeText(location.href);
              setMessage(tr("تم نسخ الرابط"));
            }
          } catch (e) {
            if ((e as Error).name !== "AbortError")
              setMessage(tr("يمكنك نسخ رابط الصفحة من شريط العنوان."));
          }
        }}
      >
        <Icon name="share" />{tr("مشاركة المشروع")}
      </button>
      {message && <span role="status">{message}</span>}
    </div>
  );
}
