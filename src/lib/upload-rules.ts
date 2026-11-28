export const ALLOWED_UPLOAD_TYPES = ["application/pdf", "image/jpeg", "image/png"] as const;
export type UploadMimeType = (typeof ALLOWED_UPLOAD_TYPES)[number];
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export type UploadCheck = "ok" | "type" | "size";

export function isAllowedType(type: string): type is UploadMimeType {
  return (ALLOWED_UPLOAD_TYPES as readonly string[]).includes(type);
}

/** Saarthi accepts PDF, JPG and PNG documents up to the size limit. */
export function checkUpload(file: { type: string; size: number }): UploadCheck {
  if (!isAllowedType(file.type)) return "type";
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) return "size";
  return "ok";
}
