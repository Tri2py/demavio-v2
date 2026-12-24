"use client";

import { useTranslation } from "./Preferences";

export function DisclosureLabel() {
  const tr = useTranslation();
  return (
    <span className="disclosure-label" aria-hidden="true">
      <span>{tr("عرض")}</span>
      <span>{tr("إخفاء")}</span>
    </span>
  );
}
