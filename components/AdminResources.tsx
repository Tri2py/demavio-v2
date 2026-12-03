"use client";
import { useState } from "react";
import type { Row } from "@/server/db";
import { useTranslation } from "./Preferences";
import { readTranslations } from "@/server/content";

export function initialResources(p: Row): Row {
  return {
    translations: readTranslations(p.translations),
    fallback_approved: !!p.fallback_approved,
    tag_ids: (p.tags || []).map((t: Row) => t.id),
    ...Object.fromEntries(
      ["features", "media", "demos", "downloads"].map((key) => [
        key,
        (p[key] || []).map((r: Row) => ({
          ...r,
          ...Object.fromEntries(
            Object.entries(r)
              .filter(([k]) =>
                [
                  "implemented",
                  "approved",
                  "local_fixture",
                  "isolation_approved",
                ].includes(k),
              )
              .map(([k, v]) => [k, !!v]),
          ),
          translations: readTranslations(r.translations),
        })),
      ]),
    ),
  };
}
type Field = {
  key: string;
  label: string;
  type?: "textarea" | "checkbox" | "number";
  options?: [string, string][];
};
const resources: Record<
  string,
  { title: string; fields: Field[]; defaults: Row }
> = {
  features: {
    title: "المميزات",
    defaults: {
      name: "",
      description: "",
      limitations: "",
      implemented: false,
    },
    fields: [
      { key: "name", label: "الاسم" },
      { key: "description", label: "الوصف", type: "textarea" },
      { key: "limitations", label: "القيود", type: "textarea" },
      { key: "implemented", label: "ميزة منفذة", type: "checkbox" },
    ],
  },
  media: {
    title: "الصور والفيديو",
    defaults: { kind: "image", image: "", url: "", alt: "", order: 0 },
    fields: [
      {
        key: "kind",
        label: "النوع",
        options: [
          ["image", "صورة"],
          ["video", "فيديو"],
        ],
      },
      { key: "url", label: "رابط خارجي HTTPS" },
      { key: "alt", label: "النص البديل أو وصف الفيديو" },
      { key: "order", label: "ترتيب العرض", type: "number" },
    ],
  },
  demos: {
    title: "إدارة التجارب",
    defaults: {
      kind: "live",
      status: "maintenance",
      url: "",
      platform: "",
      roles: "",
      description: "",
      cleanup_policy: "",
      session_minutes: 30,
      local_fixture: false,
      isolation_approved: false,
    },
    fields: [
      {
        key: "kind",
        label: "نوع التجربة",
        options: [
          ["live", "تطبيق حي"],
          ["representation", "تمثيل تفاعلي"],
          ["video", "فيديو"],
          ["install", "نسخة تثبيت"],
        ],
      },
      {
        key: "status",
        label: "الحالة",
        options: [
          ["active", "فعالة"],
          ["maintenance", "صيانة"],
          ["disabled", "معطلة"],
        ],
      },
      { key: "url", label: "رابط خارجي HTTPS" },
      { key: "platform", label: "المنصة" },
      { key: "roles", label: "الأدوار" },
      { key: "description", label: "ما يمكنك تجربته", type: "textarea" },
      {
        key: "cleanup_policy",
        label: "سياسة تنظيف بيانات التجربة",
        type: "textarea",
      },
      {
        key: "session_minutes",
        label: "مدة الجلسة المقترحة بالدقائق",
        type: "number",
      },
      {
        key: "isolation_approved",
        label: "تم التحقق من عزل التجربة عن الإنتاج",
        type: "checkbox",
      },
      {
        key: "local_fixture",
        label: "تمثيل محلي للتطوير فقط",
        type: "checkbox",
      },
    ],
  },
  downloads: {
    title: "التنزيلات العامة",
    defaults: { label: "", url: "", approved: false },
    fields: [
      { key: "label", label: "العنوان" },
      { key: "url", label: "رابط خارجي HTTPS" },
      { key: "approved", label: "معتمد للنشر العام", type: "checkbox" },
    ],
  },
};
const englishFields: Record<string, [string, string][]> = {
  features: [
    ["name", "الاسم"],
    ["description", "الوصف"],
    ["limitations", "القيود"],
  ],
  media: [["alt", "النص البديل أو وصف الفيديو"]],
  demos: [
    ["platform", "المنصة"],
    ["roles", "الأدوار"],
    ["description", "الوصف"],
    ["cleanup_policy", "سياسة تنظيف بيانات التجربة"],
  ],
  downloads: [["label", "العنوان"]],
};
export function EnglishFields({
  value,
  onChange,
  fields,
}: {
  value: Row;
  onChange: (v: Row) => void;
  fields: [string, string][];
}) {
  const tr = useTranslation(),
    translations = readTranslations(value);
  return (
    <details className="resource-translations">
      <summary>{tr("المحتوى الإنكليزي")}</summary>
      <div className="form-grid">
        {fields.map(([key, label]) => (
          <label key={key}>
            {tr(label)}
            <textarea
              dir="ltr"
              lang="en"
              value={translations.en?.[key] || ""}
              onChange={(e) =>
                onChange({
                  ...translations,
                  en: { ...translations.en, [key]: e.target.value },
                })
              }
            />
          </label>
        ))}
      </div>
    </details>
  );
}
export function ProjectResources({
  value,
  onChange,
  terms,
  onBusy,
}: {
  value: Row;
  onChange: React.Dispatch<React.SetStateAction<Row>>;
  terms: Row[];
  onBusy: (busy: boolean) => void;
}) {
  const tr = useTranslation(),
    [uploading, setUploading] = useState(""),
    [error, setError] = useState("");
  function change(collection: string, index: number, patch: Row) {
    onChange((current) => ({
      ...current,
      [collection]: current[collection].map((item: Row, n: number) =>
        n === index ? { ...item, ...patch } : item,
      ),
    }));
  }
  async function upload(file: File, index: number) {
    setUploading(String(index));
    onBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("file", file);
      const response = await fetch("/api/v1/admin/upload/", {
        method: "POST",
        body: form,
      });
      const result = await response.json();
      if (!response.ok)
        throw Error(result.error?.message || tr("تعذر رفع الملف."));
      change("media", index, {
        image: result.path,
        url: "",
        kind: result.kind,
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading("");
      onBusy(false);
    }
  }
  return (
    <>
      <EnglishFields
        value={value.translations}
        onChange={(translations) => onChange({ ...value, translations })}
        fields={[
          ["name", "الاسم"],
          ["description", "الوصف"],
          ["problem", "المشكلة"],
          ["audience", "الجمهور"],
          ["story", "قصة المشروع"],
          ["limitations", "القيود"],
          ["roles", "الأدوار"],
          ["operating_requirements", "متطلبات التشغيل"],
          ["offer_rights", "حقوق الاستخدام"],
          ["offer_installation", "التركيب"],
          ["offer_hosting", "الاستضافة"],
          ["offer_support", "الدعم"],
          ["offer_updates", "التحديثات"],
          ["price_notes", "ملاحظات السعر"],
        ]}
      />
      <label className="check">
        <input
          type="checkbox"
          checked={value.fallback_approved}
          onChange={(e) =>
            onChange({ ...value, fallback_approved: e.target.checked })
          }
        />
        {tr("اعتماد الرسم التوضيحي بديلًا للصورة")}
      </label>
      <fieldset>
        <legend>{tr("الكلمات الدلالية")}</legend>
        {terms
          .filter((t) => t.kind === "tag")
          .map((t) => (
            <label className="check" key={t.id}>
              <input
                type="checkbox"
                checked={value.tag_ids.includes(t.id)}
                onChange={(e) =>
                  onChange({
                    ...value,
                    tag_ids: e.target.checked
                      ? [...value.tag_ids, t.id]
                      : value.tag_ids.filter((id: number) => id !== t.id),
                  })
                }
              />
              {tr(t.name)}
            </label>
          ))}
      </fieldset>
      {error && (
        <p role="alert" className="next-error">
          {tr(error)}
        </p>
      )}
      {Object.entries(resources).map(([key, config]) => (
        <fieldset
          key={key}
          className="resource-section"
          disabled={uploading !== ""}
        >
          <legend>{tr(config.title)}</legend>
          {value[key].map((item: Row, index: number) => (
            <div key={item.id || `new-${index}`} className="resource-item">
              <div className="form-grid">
                {config.fields.map((field) => (
                  <label
                    key={field.key}
                    className={field.type === "checkbox" ? "check" : undefined}
                  >
                    {tr(field.label)}
                    {field.options ? (
                      <select
                        value={item[field.key]}
                        onChange={(e) =>
                          change(key, index, { [field.key]: e.target.value })
                        }
                      >
                        {field.options.map(([v, label]) => (
                          <option key={v} value={v}>
                            {tr(label)}
                          </option>
                        ))}
                      </select>
                    ) : field.type === "checkbox" ? (
                      <input
                        type="checkbox"
                        checked={!!item[field.key]}
                        onChange={(e) =>
                          change(key, index, { [field.key]: e.target.checked })
                        }
                      />
                    ) : field.type === "textarea" ? (
                      <textarea
                        value={item[field.key] || ""}
                        onChange={(e) =>
                          change(key, index, { [field.key]: e.target.value })
                        }
                      />
                    ) : (
                      <input
                        type={field.type || "text"}
                        min={field.key === "session_minutes" ? 1 : 0}
                        value={item[field.key] ?? ""}
                        onChange={(e) =>
                          change(key, index, {
                            [field.key]:
                              field.type === "number"
                                ? Number(e.target.value)
                                : e.target.value,
                          })
                        }
                      />
                    )}
                  </label>
                ))}
              </div>
              {key === "media" && (
                <div>
                  <label>
                    {tr("رفع صورة أو فيديو")}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/gif,image/webp,video/mp4,video/webm"
                      disabled={uploading !== ""}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void upload(file, index);
                      }}
                    />
                  </label>
                  <p className="status-note">
                    {tr(
                      "الصور حتى 5MB والفيديو حتى 50MB. لا يبدأ الفيديو تلقائيًا.",
                    )}
                  </p>
                  {item.image && (
                    <a
                      href={`/media/${item.image}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {tr("عرض الملف المرفوع")}
                    </a>
                  )}
                  {uploading === String(index) && (
                    <p role="status">{tr("جارٍ الرفع…")}</p>
                  )}
                </div>
              )}
              {key === "demos" && (
                <p className="status-note">
                  {tr(
                    "مدة الجلسة وصف للتجربة. إنهاء الجلسات وتنظيف التطبيق الخارجي يتطلبان ربطًا خاصًا به.",
                  )}
                </p>
              )}
              <EnglishFields
                value={item.translations}
                fields={englishFields[key]}
                onChange={(translations) =>
                  change(key, index, { translations })
                }
              />
              <button
                type="button"
                className="button secondary small"
                onClick={() =>
                  onChange({
                    ...value,
                    [key]: value[key].filter(
                      (_: Row, n: number) => n !== index,
                    ),
                  })
                }
              >
                {tr("إزالة العنصر")}
              </button>
            </div>
          ))}
          <button
            type="button"
            className="button secondary"
            disabled={uploading !== ""}
            onClick={() =>
              onChange({
                ...value,
                [key]: [
                  ...value[key],
                  { ...config.defaults, translations: {} },
                ],
              })
            }
          >
            {tr("إضافة عنصر")}
          </button>
        </fieldset>
      ))}
    </>
  );
}
