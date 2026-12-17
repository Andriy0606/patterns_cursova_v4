import { randomBytes } from "node:crypto";
import { createReadStream, existsSync, type ReadStream } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const uploadsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../uploads");

const types: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
};

export async function saveUpload(bytes: Buffer, extension: string): Promise<string> {
  await mkdir(uploadsDir, { recursive: true });
  const name = `${randomBytes(16).toString("hex")}${extension}`;
  await writeFile(path.join(uploadsDir, name), bytes);
  return `/api/uploads/${name}`;
}

export function openUpload(name: string): { stream: ReadStream; type: string } | null {
  const extension = path.extname(name).toLowerCase();
  const type = types[extension];
  if (!type || !/^[a-f0-9]{32}\.(jpg|png|gif|webp)$/.test(name)) {
    return null;
  }
  const filePath = path.resolve(uploadsDir, name);
  const relative = path.relative(uploadsDir, filePath);
  if (relative.startsWith("..") || path.isAbsolute(relative) || !existsSync(filePath)) {
    return null;
  }
  return { stream: createReadStream(filePath), type };
}
