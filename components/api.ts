import { translator } from "@/server/translations";

export async function post(path: string, data: unknown) {
  const tr = translator(document.documentElement.lang === "en" ? "en" : "ar");
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), path === "assistant/message" ? 45000 : path.startsWith("assistant/") ? 35000 : 15000);
  try {
    const response = await fetch("/api/v1/" + path + "/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      signal: controller.signal,
    });
    const result = await response.json().catch(() => { throw new Error(tr("تعذر قراءة الرد. حاول مرة أخرى بعد قليل.")); });
    if (!response.ok)
      throw new Error(tr(result.error?.message || "تعذر إتمام العملية."));
    return result;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError")
      throw new Error(
        tr(path.startsWith("assistant/") ? "استغرق المساعد وقتًا أطول من المتوقع. احتفظنا بنصك؛ حاول مرة أخرى." : "انتهت مهلة الرد. لم نؤكد الحفظ؛ أعد المحاولة بنفس الطلب."),
      );
    if(error instanceof TypeError) throw new Error(tr("تعذر الاتصال. تحقق من الإنترنت ثم أعد المحاولة؛ لم نؤكد الحفظ."));
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
