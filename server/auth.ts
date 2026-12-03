import { userForSession, ServiceError, administrator } from "./security";
import type { Row } from "./db";
export async function currentStaff(cookie?: string) {
  return userForSession(cookie);
}
export function authorizeStaff(
  user: Row,
  roles = ["administrator", "editor", "handler"],
) {
  if (!administrator(user) && !roles.includes(user.role))
    throw new ServiceError("forbidden", "ليس لديك صلاحية.", 403);
  return user;
}
export async function requireStaff(
  localCookie?: string,
  roles = ["administrator", "editor", "handler"],
) {
  const user = await currentStaff(localCookie);
  if (!user)
    throw new ServiceError("unauthenticated", "سجل الدخول أولًا.", 401);
  return authorizeStaff(user, roles);
}
