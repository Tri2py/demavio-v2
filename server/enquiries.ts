import { randomUUID } from "node:crypto";
import { enquirySchema, updateEnquirySchema } from "./contracts";
import { one, all, run, insert, transaction, now, type Row } from "./db";
import { projects, publicProject } from "./catalog";
import {
  hash,
  ServiceError,
  verifyConversation,
  audit,
  administrator,
  permittedEnquiries,
} from "./security";
export async function saveEnquiry(
  input: unknown,
  beforeCreate?: (contact: { email: string; phone: string }) => Promise<void>,
) {
  const data = enquirySchema.parse(input),
    { idempotency_key, ...payload } = data;
  const digest = hash(JSON.stringify(payload));
  return await transaction(async () => {
    await run(
      "SELECT pg_advisory_xact_lock(hashtextextended(?,0))",
      idempotency_key,
    );
    const existing = await one(
      "SELECT reference,payload_hash FROM platform_app_enquiry WHERE idempotency_key=?",
      idempotency_key.replaceAll("-", ""),
    );
    if (existing) {
      if (existing.payload_hash !== digest)
        throw new ServiceError(
          "idempotency_conflict",
          "استُخدم مفتاح الإرسال لطلب مختلف.",
          409,
        );
      return { reference: existing.reference, created: false, persisted: true };
    }
    await beforeCreate?.({ email: data.email, phone: data.phone });
    const catalog = await projects();
    const selected = data.project_ids.map((id) =>
      catalog.find((p) => p.id === id),
    );
    if (selected.some((p) => !p))
      throw new ServiceError(
        "project_unavailable",
        "تغير نشر أحد المشاريع. راجع اختيارك.",
        409,
      );
    if (
      ["purchase", "customization"].includes(data.kind) &&
      selected.some((p) => !["ready", "customizable"].includes(p!.availability))
    )
      throw new ServiceError(
        "offer_unavailable",
        "هذا العرض غير متاح حاليًا.",
        409,
      );
    const conversation = data.conversation_id
      ? await verifyConversation(data.conversation_id, data.conversation_token)
      : null;
    const reference =
      "REQ-" + randomUUID().replaceAll("-", "").slice(0, 16).toUpperCase();
    const {
      project_ids,
      consent,
      reviewed,
      conversation_id,
      conversation_token,
      ...fields
    } = payload;
    const id = await insert("platform_app_enquiry", {
      ...fields,
      idempotency_key: idempotency_key.replaceAll("-", ""),
      payload_hash: digest,
      reference,
      consent_at: now(),
      created_at: now(),
      status: "new",
      closure_reason: "",
      conversation_id: conversation?.id || null,
      assigned_to_id: null,
      closed_at: null,
    });
    for (const project of selected)
      await insert("platform_app_enquiryprojectsnapshot", {
        enquiry_id: id,
        project_id: project!.id,
        content: JSON.stringify(publicProject(project!)),
      });
    await insert("platform_app_enquirystatushistory", {
      enquiry_id: id,
      previous: "",
      current: "new",
      actor_id: null,
      created_at: now(),
    });
    await audit("enquiry_created", String(id));
    return { reference, created: true, persisted: true };
  });
}
export { enquiryTransitions as transitions } from "./enquiry-status-labels";
import { enquiryTransitions as transitions } from "./enquiry-status-labels";
export async function enquiryDetail(user: Row, id: number): Promise<Row> {
  const row = (await permittedEnquiries(user)).find((e) => e.id === id);
  if (!row) throw new ServiceError("not_found", "الطلب غير متاح.", 404);
  return {
    ...row,
    history: await all(
      "SELECT h.*,u.email AS actor FROM platform_app_enquirystatushistory h LEFT JOIN platform_app_adminuser u ON u.id=h.actor_id WHERE h.enquiry_id=? ORDER BY h.id",
      id,
    ),
    notes: await all(
      "SELECT n.*,u.email AS actor FROM platform_app_internalnote n LEFT JOIN platform_app_adminuser u ON u.id=n.actor_id WHERE n.enquiry_id=? ORDER BY n.id",
      id,
    ),
    snapshots: (
      await all(
        "SELECT content FROM platform_app_enquiryprojectsnapshot WHERE enquiry_id=?",
        id,
      )
    ).map((s) => JSON.parse(s.content)),
  };
}
export async function updateEnquiry(user: Row, id: number, input: unknown) {
  const data = updateEnquirySchema.parse(input);
  return await transaction(async () => {
    await run("SELECT id FROM platform_app_enquiry WHERE id=? FOR UPDATE", id);
    const e = await enquiryDetail(user, id),
      status = data.status || e.status;
    if (status !== e.status && !transitions[e.status].includes(status))
      throw new ServiceError(
        "invalid_transition",
        "انتقال الحالة غير مسموح.",
        409,
      );
    if (status === "closed" && !data.closure_reason.trim())
      throw new ServiceError("closure_reason_required", "حدد سبب الإغلاق.");
    let assignee = e.assigned_to_id;
    if (data.assigned_to !== undefined) {
      if (!administrator(user))
        throw new ServiceError("forbidden", "ليس لديك صلاحية التعيين.", 403);
      assignee = data.assigned_to;
      if (
        assignee &&
        !(await one(
          "SELECT id FROM platform_app_adminuser WHERE id=? AND is_active=1 AND is_staff=1 AND role IN ('handler','administrator')",
          assignee,
        ))
      )
        throw new ServiceError("invalid_assignee", "المسؤول غير صالح.");
    }
    await run(
      "UPDATE platform_app_enquiry SET status=?,assigned_to_id=?,closure_reason=?,closed_at=? WHERE id=?",
      status,
      assignee,
      status === "closed" ? data.closure_reason : e.closure_reason,
      status === "closed" ? now() : e.closed_at,
      id,
    );
    if (status !== e.status)
      await insert("platform_app_enquirystatushistory", {
        enquiry_id: id,
        previous: e.status,
        current: status,
        actor_id: user.id,
        created_at: now(),
      });
    if (data.note)
      await insert("platform_app_internalnote", {
        enquiry_id: id,
        text: data.note,
        actor_id: user.id,
        created_at: now(),
      });
    await audit("enquiry_updated", String(id), user.id);
    return await enquiryDetail(user, id);
  });
}
