-- Id lama (cuid) memuat waktu kirim sampai milidetik. Ganti dengan UUID acak;
-- tidak ada tabel lain yang merujuk id ini.
UPDATE "AnonFeedback" SET "id" = gen_random_uuid()::text;
