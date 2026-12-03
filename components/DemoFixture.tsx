"use client";
import { useTranslation } from "@/components/Preferences";

import { useState } from "react";
export function DemoFixture({ name }: { name: string }) {
  const tr = useTranslation();
  const [items, setItems] = useState([{ name: tr("عنصر توضيحي"), count: 3 }]);
  return (
    <section className="section">
      <h1>{tr(name)}</h1>
      <p className="notice">
        {tr(
          "تمثيل محلي ببيانات مصطنعة فقط. البيانات في هذا التبويب وتختفي عند تحديثه؛ هذا ليس التطبيق الكامل.",
        )}
      </p>
      <div className="form-panel">
        <h2>{tr("قائمة تجريبية")}</h2>
        <ul>
          {items.map((i, n) => (
            <li key={n}>
              {tr(i.name)} — {tr(i.count)}
            </li>
          ))}
        </ul>
        <form
          className="admin-editor"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setItems([
              ...items,
              { name: String(f.get("name")), count: Number(f.get("count")) },
            ]);
            e.currentTarget.reset();
          }}
        >
          <label>
            {tr("اسم عنصر توضيحي")}
            <input name="name" required maxLength={80} />
          </label>
          <label>
            {tr("الكمية")}
            <input
              name="count"
              type="number"
              min="1"
              max="100"
              required
              defaultValue="1"
            />
          </label>
          <button type="submit">{tr("إضافة محلية")}</button>
        </form>
        <button
          className="button secondary"
          type="button"
          onClick={() => setItems([])}
        >
          {tr("تنظيف بيانات التجربة")}
        </button>
      </div>
    </section>
  );
}
