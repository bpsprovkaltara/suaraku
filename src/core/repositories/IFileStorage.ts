export type SaveFileInput = {
  buffer: Buffer;
  originalName: string;
};

export type StoredFileRef = {
  path: string;
};

export interface IFileStorage {
  save(ticketId: string, file: SaveFileInput): Promise<StoredFileRef>;
  read(storagePath: string): Promise<Buffer>;
  delete(storagePath: string): Promise<void>;
}
