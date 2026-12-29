import { ok, requireSession, withErrorMapping } from "@/interface-adapters/http";
import { konfigurasiPushKlien } from "@/application/composition/notifikasi";

// GET = konfigurasi publik Firebase untuk /m. `firebase: null` berarti push
// belum diatur di server, sehingga tombol aktifkan push tidak ditampilkan.
export const GET = withErrorMapping(async () => {
  await requireSession();
  return ok({ firebase: konfigurasiPushKlien() });
});
