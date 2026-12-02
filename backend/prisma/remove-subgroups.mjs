import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const database = new PrismaClient();
const apply = process.argv.includes('--apply');
const quote = (name) => '`' + name.replaceAll('`', '``') + '`';

try {
  const columns = await database.$queryRawUnsafe(
    "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gruplar' AND COLUMN_NAME = 'ust_grup_id'",
  );
  if (!columns.length) {
    console.log('Alt grup alani bulunamadi. Islem gerekmiyor.');
  } else {
    const [counts] = await database.$queryRawUnsafe(
      "SELECT (SELECT COUNT(*) FROM gruplar WHERE ust_grup_id IS NOT NULL) AS groupCount, (SELECT COUNT(*) FROM urunler u JOIN gruplar g ON g.id = u.grup_id WHERE g.ust_grup_id IS NOT NULL) AS productCount",
    );
    console.log(`Silinecek alt grup: ${counts.groupCount}, urun: ${counts.productCount}`);
    if (apply) {
      const foreignKeys = await database.$queryRawUnsafe(
        "SELECT DISTINCT CONSTRAINT_NAME AS name FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gruplar' AND COLUMN_NAME = 'ust_grup_id' AND REFERENCED_TABLE_NAME IS NOT NULL",
      );
      const indexes = await database.$queryRawUnsafe(
        "SELECT DISTINCT INDEX_NAME AS name FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'gruplar' AND COLUMN_NAME = 'ust_grup_id'",
      );
      await database.$transaction(async (tx) => {
        await tx.$executeRawUnsafe(`
          INSERT INTO sefim_esler (restoran_id, kind, sefim_anahtar, yerel_id, esitleme_gizledi, elle)
          SELECT m.restoran_id, 'skip', m.sefim_anahtar, 0, FALSE, FALSE
          FROM sefim_esler m
          JOIN urunler u ON u.id = m.yerel_id AND u.restoran_id = m.restoran_id
          JOIN gruplar g ON g.id = u.grup_id
          WHERE m.kind = 'product' AND g.ust_grup_id IS NOT NULL
          ON DUPLICATE KEY UPDATE yerel_id = 0
        `);
        await tx.$executeRawUnsafe(`
          DELETE m FROM sefim_esler m
          JOIN urunler u ON u.id = m.yerel_id AND u.restoran_id = m.restoran_id
          JOIN gruplar g ON g.id = u.grup_id
          WHERE m.kind = 'product' AND g.ust_grup_id IS NOT NULL
        `);
        await tx.$executeRawUnsafe(`
          DELETE m FROM sefim_esler m
          JOIN gruplar g ON g.id = m.yerel_id AND g.restoran_id = m.restoran_id
          WHERE m.kind = 'group' AND g.ust_grup_id IS NOT NULL
        `);
        await tx.$executeRawUnsafe('DELETE u FROM urunler u JOIN gruplar g ON g.id = u.grup_id WHERE g.ust_grup_id IS NOT NULL');
        await tx.$executeRawUnsafe('DELETE FROM gruplar WHERE ust_grup_id IS NOT NULL');
      }, { timeout: 120_000 });
      const clauses = [
        ...foreignKeys.map(({ name }) => `DROP FOREIGN KEY ${quote(name)}`),
        ...indexes.map(({ name }) => `DROP INDEX ${quote(name)}`),
        'DROP COLUMN ust_grup_id',
      ];
      await database.$executeRawUnsafe(`ALTER TABLE gruplar ${clauses.join(', ')}`);
      console.log('Alt gruplar, urunleri ve ust_grup_id alani kaldirildi.');
    }
  }
} finally {
  await database.$disconnect();
}
