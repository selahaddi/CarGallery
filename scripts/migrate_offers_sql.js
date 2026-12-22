/**
 * Eski Supabase projesinden alınmış teklif yedeğini (yedekler/offers.json) yeni projeye
 * aktarmak için SQL üretir. Çıktı KİŞİSEL VERİ içerir: yedekler/ altına yazılır (git'e girmez).
 * Yalnızca UUID kimlikli (Supabase'den gelen) kayıtlar aktarılır; yerel test kayıtları atlanır.
 */
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const rows = JSON.parse(fs.readFileSync(path.join(root, 'yedekler', 'offers.json'), 'utf-8'))
  .filter((o) => /^[0-9a-f-]{36}$/i.test(String(o.id)));
const json = JSON.stringify(rows);
if (json.includes('$json$')) throw new Error('Veride beklenmeyen $json$ dizisi var');
const sql = `-- Eski projeden teklif aktarımı (${rows.length} kayıt). KİŞİSEL VERİ: paylaşmayın.
insert into public.offers
select * from jsonb_populate_recordset(null::public.offers, $json$${json}$json$::jsonb)
on conflict (id) do nothing;
`;
const out = path.join(root, 'yedekler', 'offers_aktarim.sql');
fs.writeFileSync(out, sql, { mode: 0o600 });
console.log(`${out} yazıldı (${rows.length} teklif).`);
