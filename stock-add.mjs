// けいがOKした下書き（非公開の保管場所の threads/queue.json）を、Google側の在庫シートに足す。
// この保管場所は公開なので、本文・住所・鍵は記録に出さない。記録は「成功／失敗／待ちなし」だけ。
// 足し終えた分は threads/added/ に移す（非公開側）。
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
async function main() {
  const URL_ = process.env.DASHBOARD_SYNC_URL, dir = process.env.QUEUE_DIR;
  if (!URL_ || !dir) throw new Error('setting');
  const q = join(dir, 'queue.json');
  if (!existsSync(q)) return '待ちなし';
  const queue = JSON.parse(readFileSync(q, 'utf8'));
  if (!Array.isArray(queue.items) || !queue.items.length) return '待ちなし';
  const u = new URL(URL_), key = u.searchParams.get('key');
  if (!key) throw new Error('setting');
  const base = u.origin + u.pathname;
  const r = await fetch(base, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'threads_stock_add', key, items: queue.items }) });
  const res = await r.json();
  if (typeof res.added !== 'number') throw new Error('data');
  const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  mkdirSync(join(dir, 'added'), { recursive: true });
  writeFileSync(join(dir, 'added', day + '.json'), JSON.stringify({ ...queue, result: res }, null, 1));
  rmSync(q);
  return '成功';
}
main().then((m) => console.log(m), (e) => { console.log('失敗（' + (e && e.message === 'setting' ? '設定がない' : e && e.message === 'data' ? '在庫に足せなかった' : '送れない') + '）'); process.exit(1); });
