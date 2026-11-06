"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/presentation/hooks/use-toast";

export function TicketCreatedToast({ kode }: { kode: string }) {
  const params = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (params.get("created") !== "1") return;
    toast({ title: "Tiket berhasil dibuat", description: `Kode tiket Anda: ${kode}` });
    if (params.get("uploadError") === "1") {
      toast({
        title: "Sebagian lampiran gagal diunggah",
        description: "Tiket sudah tersimpan, namun tidak semua berkas berhasil dilampirkan.",
        variant: "destructive",
      });
    }
    router.replace(`/tiket/${kode}`, { scroll: false });
  }, [params, kode, router, toast]);

  return null;
}
