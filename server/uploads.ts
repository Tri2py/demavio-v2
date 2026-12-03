import { randomUUID } from "node:crypto";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { resolve, sep, extname, dirname } from "node:path";
import { ServiceError } from "./security";

// Runtime volume: uploaded files must not be bundled into the server build.
export function mediaRoot() {
  return resolve(
    /* turbopackIgnore: true */ process.env.MEDIA_ROOT ||
      resolve(process.cwd(), "public/media"),
  );
}
export function resolveMedia(path: string) {
  if (
    !/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+$/.test(path) ||
    path.includes("..")
  )
    throw new ServiceError("invalid_media", "مسار الملف غير صالح.", 404);
  const root = mediaRoot(),
    target = resolve(root, path);
  if (!target.startsWith(root + sep))
    throw new ServiceError("invalid_media", "مسار الملف غير صالح.", 404);
  return target;
}
export const mediaTypes: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};
export function detectMedia(bytes: Uint8Array) {
  const b = Buffer.from(bytes);
  if (
    b.length >= 8 &&
    b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return { ext: "png", kind: "image", mime: "image/png" };
  if (b.length >= 3 && b[0] === 255 && b[1] === 216 && b[2] === 255)
    return { ext: "jpg", kind: "image", mime: "image/jpeg" };
  if (["GIF87a", "GIF89a"].includes(b.subarray(0, 6).toString()))
    return { ext: "gif", kind: "image", mime: "image/gif" };
  if (
    b.subarray(0, 4).toString() === "RIFF" &&
    b.subarray(8, 12).toString() === "WEBP"
  )
    return { ext: "webp", kind: "image", mime: "image/webp" };
  if (b.length >= 12 && b.subarray(4, 8).toString() === "ftyp")
    return { ext: "mp4", kind: "video", mime: "video/mp4" };
  if (b.length >= 4 && b.subarray(0, 4).equals(Buffer.from([26, 69, 223, 163])))
    return { ext: "webm", kind: "video", mime: "video/webm" };
  throw new ServiceError(
    "invalid_media",
    "الملف ليس صورة أو فيديو مدعومًا.",
    415,
  );
}
export async function storeUpload(file: File) {
  if (!file.size || file.size > 50 * 1024 * 1024)
    throw new ServiceError(
      "file_too_large",
      "الحد الأقصى للفيديو 50MB وللصورة 5MB.",
      413,
    );
  const buffer = Buffer.from(await file.arrayBuffer()),
    type = detectMedia(buffer);
  if (type.kind === "image" && buffer.length > 5 * 1024 * 1024)
    throw new ServiceError("file_too_large", "الحد الأقصى للصورة 5MB.", 413);
  const path = `uploads/${randomUUID()}.${type.ext}`;
  await mkdir(dirname(resolveMedia(path)), { recursive: true });
  await writeFile(resolveMedia(path), buffer, { flag: "wx" });
  return { path, url: `/media/${path}`, kind: type.kind };
}
export async function readMedia(path: string) {
  const mime = mediaTypes[extname(path).toLowerCase()];
  if (!mime)
    throw new ServiceError("invalid_media", "نوع الملف غير صالح.", 404);
  return {
    bytes: await readFile(/* turbopackIgnore: true */ resolveMedia(path)),
    mime,
  };
}
