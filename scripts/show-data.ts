import Database from 'better-sqlite3';

const db = new Database('server/data/acm-kb.db');

console.log('=== 知识点总数 ===');
const count = db.prepare('SELECT COUNT(*) as count FROM knowledge_points').get() as any;
console.log(`共 ${count.count} 条\n`);

console.log('=== 最近 10 条知识点 ===');
const rows = db.prepare(`
  SELECT uuid, title, category, source, word_count, created_at
  FROM knowledge_points
  ORDER BY id DESC
  LIMIT 10
`).all() as any[];

for (const r of rows) {
  console.log(`  [${r.category}] ${r.title}`);
  console.log(`    uuid: ${r.uuid} | 来源: ${r.source} | 字数: ${r.word_count} | 时间: ${r.created_at}`);
  console.log();
}

console.log('=== 数据库表结构 ===');
for (const t of db.prepare(`SELECT name FROM sqlite_master WHERE type='table' ORDER BY name`).all() as any[]) {
  console.log(`  ${t.name}`);
}

db.close();
