import { z } from "zod";
import { one, all } from "./db";
import { hash, rateLimit, ServiceError } from "./security";

const schema = z
  .object({
    reference: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^REQ-[A-F0-9]{16}$/),
    contact: z.string().trim().min(3).max(254),
  })
  .strict();
export async function trackEnquiry(input: unknown) {
  const d = schema.parse(input);
  // Rate-limit each reference as well as the endpoint. Never log contact details.
  await rateLimit("tracking:global", 300, 300);
  await rateLimit("tracking:" + hash(d.reference), 10, 300);
  const phone = d.contact
    .replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)))
    .replace(/[\s()\-]/g, "");
  const row = await one(
    "SELECT id,reference,status,created_at FROM platform_app_enquiry WHERE reference=? AND ((email<>'' AND lower(email)=?) OR (phone<>'' AND phone=?))",
    d.reference,
    d.contact.toLowerCase(),
    phone,
  );
  if (!row)
    throw new ServiceError(
      "tracking_not_found",
      "لم نجد طلبًا بهذه البيانات. تحقق من المرجع ووسيلة التواصل المستخدمة عند الإرسال.",
      404,
    );
  const history = await all(
    "SELECT current,created_at FROM platform_app_enquirystatushistory WHERE enquiry_id=? ORDER BY id",
    row.id,
  );
  // An explicit allowlist: no names, contacts, brief, internal notes, staff or closure reasons.
  return {
    reference: row.reference,
    status: row.status,
    created_at: row.created_at,
    history,
  };
}
