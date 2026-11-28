import type { UploadMimeType } from "./upload-rules";

const MAX_IMAGE_SIDE = 2000;

function readAsBase64(file: Blob, onProgress: (percent: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    reader.onerror = () => reject(new Error("read failed"));
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const comma = result.indexOf(",");
      if (comma < 0) reject(new Error("read failed"));
      else resolve(result.slice(comma + 1));
    };
    reader.readAsDataURL(file);
  });
}

/** Browser only. Photos are shrunk before sending so large phone pictures stay quick to read. */
export async function fileToPayload(
  file: File,
  mimeType: UploadMimeType,
  onProgress: (percent: number) => void,
): Promise<{ mimeType: UploadMimeType; dataBase64: string }> {
  if (mimeType === "application/pdf") {
    return { mimeType, dataBase64: await readAsBase64(file, onProgress) };
  }
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1) {
    bitmap.close();
    return { mimeType, dataBase64: await readAsBase64(file, onProgress) };
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas unavailable");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  onProgress(100);
  const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
  return { mimeType: "image/jpeg", dataBase64: dataUrl.slice(dataUrl.indexOf(",") + 1) };
}
