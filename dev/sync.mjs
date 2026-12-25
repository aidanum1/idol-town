// Oyun motorunu sunucu fonksiyonunun klasörüne kopyalar. Yayından önce çalıştır: npm run sync
import { copyFileSync } from 'node:fs';
for (const f of ['engine.js', 'data.js', 'donem.js']) copyFileSync(`js/${f}`, `supabase/functions/game/${f}`);
