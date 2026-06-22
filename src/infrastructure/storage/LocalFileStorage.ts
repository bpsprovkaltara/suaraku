import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

import type { IFileStorage, SaveFileInput, StoredFileRef } from "@/core/repositories/IFileStorage";

function sanitizeFileName(name: string): string {
  const base = path.basename(name).replace(/[^\w.\-() ]+/g, "_").trim();
  return base.slice(0, 120) || "lampiran";
}

export class LocalFileStorage implements IFileStorage {
  private readonly root: string;

  constructor(root = process.env.UPLOAD_DIR ?? "./var/uploads") {
    this.root = path.resolve(root);
  }

  private resolve(storageKey: string): string {
    const resolved = path.resolve(this.root, storageKey);
    if (!resolved.startsWith(this.root + path.sep) && resolved !== this.root) {
      throw new Error("Invalid storage path.");
    }
    return resolved;
  }

  async save(ticketId: string, file: SaveFileInput): Promise<StoredFileRef> {
    const key = `${ticketId}/${randomUUID()}-${sanitizeFileName(file.originalName)}`;
    const fullPath = this.resolve(key);
    await mkdir(path.dirname(fullPath), { recursive: true });
    await writeFile(fullPath, file.buffer);
    return { path: key };
  }

  async read(storagePath: string): Promise<Buffer> {
    return readFile(this.resolve(storagePath));
  }

  async delete(storagePath: string): Promise<void> {
    await unlink(this.resolve(storagePath)).catch(() => undefined);
  }
}
