# Prediksi Ujian (versi Gemini)

## Deploy ke Vercel
1. Upload folder ini ke GitHub (atau jalankan `npx vercel` di folder ini).
2. Buat API key gratis di aistudio.google.com (Get API key).
3. Di Vercel: Settings, Environment Variables, tambahkan:
   - `GEMINI_API_KEY` (wajib)
   - `GEMINI_MODEL` (opsional), default `gemini-flash-latest`. Kalau error "model not found", isi dengan nama model Flash yang tertera di AI Studio.
   - `ACCESS_CODE` (opsional), kode agar kuota tidak dipakai orang lain.
4. Redeploy.
