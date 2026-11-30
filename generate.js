export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Gunakan metode POST.' });
  const key = process.env.AQ.Ab8RN6JO-rttVvfvUrvM6SB4Z4hY4WiVZHSokkfv0ooEu5SKgQ;
  if (!key) return res.status(500).json({ error: 'GEMINI_API_KEY belum diatur di Vercel.' });
  const need = process.env.ACCESS_CODE;
  if (need && req.headers['x-access-code'] !== need)
    return res.status(401).json({ error: 'Kode akses salah.', code: 'auth' });

  const { material = '', n = 10, df = 'Sedang', mode = 'pg', fk = '', batch = 0, of = 1, exclude = [] } = req.body || {};
  const text = String(material).slice(0, 40000);
  if (text.trim().length < 80) return res.status(400).json({ error: 'Materi terlalu pendek.' });
  const N = Math.min(40, Math.max(3, parseInt(n) || 10));
  const kinds = mode === 'mix'
    ? 'Campuran: sekitar 70% pilihan ganda ("pg") dan 30% isian singkat ("isian"), urutan diacak.'
    : 'Semua soal bertipe pilihan ganda ("pg").';

  const prompt = `Kamu pembuat soal ujian profesional. Buat TEPAT ${N} soal dalam Bahasa Indonesia, hanya berdasarkan MATERI di bawah.
Tingkat kesulitan: ${String(df).slice(0, 20)}. ${kinds}
${fk ? 'Fokus pada: ' + String(fk).slice(0, 200) + '.' : ''}
${Number(of) > 1 ? `Ini batch ${Number(batch) + 1} dari ${Number(of)}: pilih topik berbeda dari batch lain, tekankan bagian materi ke-${Number(batch) + 1} dari ${Number(of)}.` : ''}
${Array.isArray(exclude) && exclude.length ? 'Jangan membuat soal yang mirip dengan daftar ini:\n' + exclude.slice(0, 60).map(x => '- ' + String(x).slice(0, 150)).join('\n') : ''}
Aturan: pg punya 4 opsi (tanpa huruf A/B/C), "jawaban" = indeks 0-3 yang benar, sebar posisi jawaban benar merata, pengecoh masuk akal. Isian: jawaban 1-4 kata, "jawaban" = string, "alternatif" = array variasi yang juga benar. Setiap soal wajib punya "pembahasan" 1-3 kalimat. Jangan ulangi soal.
GAYA SOAL (sangat penting): soal harus BERBEDA dari materi, bukan materi yang diubah sedikit kata-katanya. Dilarang memakai 4 kata berurutan yang sama dengan materi. Jangan membuat soal berpola "menurut materi..." atau melengkapi kalimat dari materi. Ubah materi menjadi soal pemahaman: kasus atau skenario baru yang belum ada di materi, penerapan konsep pada contoh lain, mengapa/bagaimana, sebab-akibat, membandingkan dua konsep, mengidentifikasi kesalahan, atau menarik kesimpulan. Pengecoh berasal dari salah paham yang umum atau konsep yang mirip. Pembahasan memakai bahasa sendiri dan menjelaskan alasan.
Balas HANYA JSON valid: {"soal":[{"tipe":"pg","pertanyaan":"..","opsi":["..","..","..",".."],"jawaban":0,"pembahasan":".."},{"tipe":"isian","pertanyaan":"..","jawaban":"..","alternatif":[],"pembahasan":".."}]}
MATERI:
"""
${text}
"""`;

  // Ganti lewat variabel GEMINI_MODEL kalau perlu (lihat nama model di aistudio.google.com)
  const model = process.env.GEMINI_MODEL || 'gemini-flash-latest';

  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 8000 },
        }),
      }
    );
    const data = await r.json();
    if (!r.ok) return res.status(502).json({ error: data?.error?.message || 'Layanan AI error.' });
    const raw = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
    const json = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
    return res.status(200).json({ soal: json.soal || [] });
  } catch (e) {
    return res.status(500).json({ error: 'Gagal membuat soal. Coba lagi.' });
  }
}
