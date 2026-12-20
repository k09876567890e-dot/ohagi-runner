// おはぎ婆の毎朝の数字を取り、非公開の保管場所（meishiki-kanri-gas）の dashboard-data/ に書く。
// この保管場所は公開なので、数字・住所・鍵は一切ここに置かず、記録にも出さない。
// 住所は秘密置き場の DASHBOARD_SYNC_URL、書き先は OUT_DIR（非公開の保管場所の中）。
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
async function main() {
const URL_ = process.env.DASHBOARD_SYNC_URL, out = process.env.OUT_DIR;
if (!URL_ || !out) throw new Error('setting');
mkdirSync(out, { recursive: true });
const r = await fetch(URL_, { redirect: 'follow' });
const s = await r.json();
if (!s.daily) throw new Error('data');
const viewsByDay = {};
for (const p of s.posts) viewsByDay[p.posted] = (viewsByDay[p.posted] || 0) + p.views;
const daily = s.daily.slice(-30).map(d => ({ date: d.date, posted_views: viewsByDay[d.date] || 0, line_adds: d.line_adds, free_readings: d.free_readings, orders: d.orders, sales: d.sales, blocks: d.blocks, followers: d.followers }));
const posts = s.posts.map(p => ({ posted: p.posted, theme: p.theme || p.head, views: p.views, likes: p.likes, replies: p.replies, reposts: p.reposts }));
const status = [{ checked: s.generated, stock_left: s.status.stock_left, stock_until: s.status.stock_until, post_failed: s.status.post_failed, orders_stuck: s.status.orders_stuck }];
writeFileSync(join(out, 'daily.json'), JSON.stringify(daily));
writeFileSync(join(out, 'posts.json'), JSON.stringify(posts));
writeFileSync(join(out, 'status.json'), JSON.stringify(status));
// スマホの小さな窓（ウィジェット）用。todo は8字前後、note は14字前後まで
const last7 = daily.slice(-7), sum = k => last7.reduce((a, d) => a + (Number(d[k]) || 0), 0);
const st = s.status, stockDays = Math.floor((Number(st.stock_left) || 0) / 2);
let todo = 'なし', note = '在庫あと' + st.stock_left + '本';
if (st.orders_stuck > 0) { todo = '止まった注文' + st.orders_stuck + '件'; note = 'Discordを見て私に一言'; }
else if (st.post_failed > 0) { todo = '投稿の失敗' + st.post_failed + '件'; note = '私に「投稿の失敗」と'; }
else if (stockDays <= 5) { todo = '在庫あと' + stockDays + '日分'; note = '私に「次の投稿」と送る'; }
const widget = { at: new Date(s.generated).toISOString().replace(/\.\d+Z$/, 'Z'), todo, note, sales: sum('sales'), orders: sum('orders'), adds: sum('line_adds'), reads: sum('free_readings'), views: sum('posted_views') };
writeFileSync(join(out, 'data.json'), JSON.stringify(widget));
}
main().then(() => console.log('成功'), (e) => { console.log('失敗（' + (e && e.message === 'setting' ? '設定がない' : e && e.message === 'data' ? '数字が返ってこない' : '取得できない') + '）'); process.exit(1); });
