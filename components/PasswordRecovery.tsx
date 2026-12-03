"use client";
import { useTranslation } from "@/components/Preferences";

import { useState, useEffect } from "react";
import Link from "next/link";
import { post } from "./api";
export function PasswordRecovery({
  reset = false,
  invalid = false,
}: {
  reset?: boolean;
  invalid?: boolean;
}) {
  const tr = useTranslation();
  const [recoveryToken, setRecoveryToken] = useState("");
  const [ready, setReady] = useState(!reset);
  const [showPassword, setShowPassword] = useState(false);
  useEffect(() => {
    if (!reset) return;
    const readToken = () => {
      const token = new URLSearchParams(window.location.hash.slice(1)).get(
        "token",
      );
      if (token) {
        setRecoveryToken(token);
        window.history.replaceState(null, "", window.location.pathname);
      }
      setReady(true);
    };
    readToken();
    window.addEventListener("hashchange", readToken);
    return () => window.removeEventListener("hashchange", readToken);
  }, [reset]);
  const [busy, setBusy] = useState(false),
    [done, setDone] = useState(false),
    [error, setError] = useState(
      invalid
        ? "رابط الاستعادة غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا."
        : "",
    );
  return (
    <div className="form-panel admin-editor auth-form">
      {done ? (
        <p className="next-success" role="status">
          {reset
            ? tr("تم تغيير كلمة المرور. سجل الدخول بكلمة المرور الجديدة.")
            : tr(
                "إذا كان البريد مسجلًا ومؤهلًا لاستلام الرسائل، ستصلك رسالة لاستعادة كلمة المرور.",
              )}
        </p>
      ) : reset && ready && !recoveryToken ? (
        <p className="next-error" role="alert">
          {tr(
            "افتح رابط الاستعادة من بريدك الإلكتروني، أو اطلب رابطًا جديدًا أدناه.",
          )}
        </p>
      ) : (
        <form
          className="recovery-fields"
          aria-busy={busy}
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            setError("");
            if (reset && form.get("password") !== form.get("confirm")) {
              setError("كلمتا المرور غير متطابقتين.");
              return;
            }
            setBusy(true);
            try {
              await post(
                reset ? "auth/reset-password" : "auth/forgot-password",
                {
                  ...Object.fromEntries(form),
                  ...(reset ? { token: recoveryToken } : {}),
                },
              );
              setDone(true);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {reset ? (
            <>
              <label>
                {tr("كلمة المرور الجديدة")}
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                  dir="ltr"
                />
              </label>
              <label>
                {tr("تأكيد كلمة المرور")}
                <input
                  name="confirm"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                  dir="ltr"
                />
              </label>
              <p>{tr("استخدم 12 حرفًا على الأقل.")}</p>
              <label className="check">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                />
                {tr("إظهار كلمة المرور")}
              </label>
            </>
          ) : (
            <label>
              {tr("البريد الإلكتروني")}
              <input
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                required
                dir="ltr"
              />
            </label>
          )}
          {error && (
            <p className="next-error" role="alert">
              {tr(error)}
            </p>
          )}
          <button disabled={busy || !ready} type="submit">
            {busy
              ? tr("جارٍ التنفيذ…")
              : reset
                ? tr("حفظ كلمة المرور")
                : tr("إرسال رابط الاستعادة")}
          </button>
        </form>
      )}
      {!done && reset && (
        <Link href="/admin/forgot-password/">
          {tr("طلب رابط استعادة جديد")}
        </Link>
      )}
      {!reset && (
        <Link href="/admin/recover-account/">
          {tr("نسيت البريد الإلكتروني أو لا أستطيع الوصول إليه")}
        </Link>
      )}
      <Link href="/admin/login/">{tr("العودة إلى تسجيل الدخول")}</Link>
    </div>
  );
}
