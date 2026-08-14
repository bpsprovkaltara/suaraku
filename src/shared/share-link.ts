// Satu-satunya bentuk `next` yang sah untuk /daftar: link share-voting
// /v/s/<token>, satu segmen, tanpa slash lanjutan. Dipakai server-side untuk
// menolak pendaftaran mandiri di luar konteks share-link, dan client-side
// untuk menentukan kapan tombol Daftar boleh muncul di halaman login.
export const SHARE_LINK_PATTERN = /^\/v\/s\/([^/]+)$/;
