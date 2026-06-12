import type { Bidang } from "@/core/entities/Bidang";

export type CreateBidangDTO = {
  slug: string;
  label: string;
  namaLengkap: string;
  color: string;
};

export type UpdateBidangDTO = Partial<CreateBidangDTO>;

export type BidangFilter = {
  search?: string;
};

export interface IBidangRepository {
  create(data: CreateBidangDTO): Promise<Bidang>;
  findById(id: string): Promise<Bidang | null>;
  findBySlug(slug: string): Promise<Bidang | null>;
  list(filter?: BidangFilter): Promise<Bidang[]>;
  update(id: string, data: UpdateBidangDTO): Promise<Bidang>;
  delete(id: string): Promise<void>;
}
