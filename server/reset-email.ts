export function resetEmail(link: URL) {
  const href = link
    .toString()
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;");
  return {
    subject: "Demavio — استعادة كلمة المرور",
    text: `طلب استعادة كلمة المرور لحساب Demavio\n\nافتح الرابط التالي خلال 15 دقيقة لاختيار كلمة مرور جديدة:\n${link.toString()}\n\nإذا لم تطلب تغيير كلمة المرور، تجاهل هذه الرسالة.\n\nReset your Demavio password using the link above. It expires in 15 minutes.`,
    html: `<!doctype html><html lang="ar" dir="rtl"><body style="margin:0;background:#080b12;color:#eef4ff;font-family:Arial,sans-serif;padding:32px 16px"><table role="presentation" style="width:100%;max-width:560px;margin:auto;background:#111827;border:1px solid #26324a;border-radius:20px"><tr><td style="padding:32px"><p dir="ltr" style="color:#38caff;font-size:24px;font-weight:bold">Demavio</p><h1 style="font-size:26px">استعادة كلمة المرور</h1><p style="line-height:1.8">وصلنا طلب لتغيير كلمة مرور حسابك. اضغط الزر لاختيار كلمة مرور جديدة.</p><p style="margin:32px 0"><a href="${href}" style="display:inline-block;background:#1474ef;color:#fff;padding:16px 28px;border-radius:12px;text-decoration:none;font-weight:bold">اختيار كلمة مرور جديدة</a></p><p style="line-height:1.8;color:#b8c5db">الرابط صالح لمدة 15 دقيقة ولمرة واحدة. إذا لم تطلب التغيير، تجاهل هذه الرسالة.</p><p dir="ltr" style="font-size:13px;line-height:1.6;color:#b8c5db">Reset your Demavio password. This link expires in 15 minutes.</p></td></tr></table></body></html>`,
  };
}
