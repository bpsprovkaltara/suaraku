export type PreferensiNotifikasi = {
  waDimatikan: boolean;
};

export interface IPreferensiNotifikasiRepository {
  ambil(userId: string): Promise<PreferensiNotifikasi | null>;
  ubah(userId: string, data: PreferensiNotifikasi): Promise<PreferensiNotifikasi>;
}
