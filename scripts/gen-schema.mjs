// Gera as partes do supabase_schema.sql que dependem do shared/siteSchema.json:
//  - seção 7: tabelas wiki_* (uma por dataset, com ADD COLUMN IF NOT EXISTS para bancos antigos)
//  - seção 9: dados iniciais de Páginas (abas/menu) e Configurações do site
// Uso: node scripts/gen-schema.mjs        (reescreve o supabase_schema.sql entre os marcadores)
// O SQL continua seguro para rodar várias vezes: só cria o que falta e não sobrescreve edições.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const schema = JSON.parse(readFileSync(join(root, 'shared/siteSchema.json'), 'utf8'));
const defaults = JSON.parse(readFileSync(join(root, 'shared/siteDefaults.json'), 'utf8'));
const sqlPath = join(root, 'supabase_schema.sql');

const camelToSnake = name => String(name).replace(/[A-Z]/g, m => `_${m.toLowerCase()}`);
const col = f => f.column || camelToSnake(f.name);

function sqlType(f) {
    switch (f.type) {
        case 'int':
            return { type: 'INTEGER', def: '0' };
        case 'float':
            return { type: 'DOUBLE PRECISION', def: '0' };
        case 'bool':
            return { type: 'BOOLEAN', def: 'false' };
        case 'list':
        case 'numlist':
            return { type: 'JSONB', def: "'[]'::jsonb" };
        case 'bignum':
            return { type: 'TEXT', def: "'0'" };
        default:
            return { type: 'TEXT', def: "''" };
    }
}

function tableSql(key, def) {
    const t = `public.${def.table}`;
    const lines = [`-- ${def.label} (${key})`, `CREATE TABLE IF NOT EXISTS ${t} (`];
    const cols = [];
    const alters = [];
    for (const f of def.fields) {
        const { type, def: d } = sqlType(f);
        if (f.name === def.pk) {
            cols.push(`    ${col(f)} ${type} PRIMARY KEY`);
        } else {
            cols.push(`    ${col(f)} ${type} NOT NULL DEFAULT ${d}`);
            alters.push(`ALTER TABLE ${t} ADD COLUMN IF NOT EXISTS ${col(f)} ${type} NOT NULL DEFAULT ${d};`);
        }
    }
    cols.push('    sort_order INTEGER NOT NULL DEFAULT 0', '    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()');
    alters.push(
        `ALTER TABLE ${t} ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;`,
        `ALTER TABLE ${t} ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();`
    );
    lines.push(cols.join(',\n'), ');', ...alters);
    lines.push(
        `CREATE INDEX IF NOT EXISTS idx_${def.table}_sort ON ${t} (sort_order);`,
        `GRANT ALL ON TABLE ${t} TO anon, authenticated, service_role;`,
        `ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;`,
        `DROP POLICY IF EXISTS "Leitura pública ${def.table}" ON ${t};`,
        `CREATE POLICY "Leitura pública ${def.table}" ON ${t} FOR SELECT USING (true);`,
        `DROP POLICY IF EXISTS "Escrita ${def.table}" ON ${t};`,
        `CREATE POLICY "Escrita ${def.table}" ON ${t} FOR ALL USING (true) WITH CHECK (true);`
    );
    return lines.join('\n');
}

function lit(f, v) {
    switch (f.type) {
        case 'int':
            return String(parseInt(v, 10) || 0);
        case 'float':
            return String(Number(v) || 0);
        case 'bool':
            return v === true || v === 'true' ? 'true' : 'false';
        case 'list':
        case 'numlist':
            return `'${JSON.stringify(Array.isArray(v) ? v : []).replace(/'/g, "''")}'::jsonb`;
        default:
            return `'${String(v ?? '').replace(/'/g, "''")}'`;
    }
}

function seedSql(key, rows) {
    const def = schema[key];
    const cols = [...def.fields.map(col), 'sort_order'];
    const pk = col(def.fields.find(f => f.name === def.pk));
    const values = rows.map((r, i) => `    (${[...def.fields.map(f => lit(f, r[f.name])), String(i)].join(', ')})`);
    return `INSERT INTO public.${def.table} (${cols.join(', ')}) VALUES\n${values.join(',\n')}\nON CONFLICT (${pk}) DO NOTHING;`;
}

const S7_START = '-- <gerado:tabelas-wiki>';
const S7_END = '-- </gerado:tabelas-wiki>';
const S9_START = '-- <gerado:paginas-config>';
const S9_END = '-- </gerado:paginas-config>';

const section7 = [
    S7_START,
    '-- ============================================================================',
    '-- 7. DADOS EDITÁVEIS DO SITE (Wiki Pesca RNG)',
    '-- Todas as informações das páginas ficam nestas tabelas e são editadas pelo botão "Editar".',
    '-- Inclui "Páginas e menu" (wiki_pages: abas novas, ordem, ícone, onde aparecem) e',
    '-- "Configurações do site" (wiki_site_settings: nome, textos do Início, rodapé, título da aba).',
    '-- Gerado por scripts/gen-schema.mjs a partir de shared/siteSchema.json. Não edite à mão.',
    '-- ============================================================================',
    '',
    Object.entries(schema)
        .map(([k, d]) => tableSql(k, d))
        .join('\n\n'),
    S7_END,
].join('\n');

const section9 = [
    S9_START,
    '-- ============================================================================',
    '-- 9. PÁGINAS (ABAS) E CONFIGURAÇÕES DO SITE — valores iniciais',
    '-- Só insere o que ainda não existe: as suas edições no site não são sobrescritas.',
    '-- Para criar uma aba nova: Editar > Páginas e menu > "Nova linha" com tipo "Página personalizada".',
    '-- ============================================================================',
    seedSql('pages', defaults.pages),
    '',
    seedSql('settings', defaults.settings),
    S9_END,
].join('\n');

let sql = readFileSync(sqlPath, 'utf8').replace(/\r\n/g, '\n');

if (sql.includes(S7_START)) {
    sql = sql.slice(0, sql.indexOf(S7_START)) + section7 + sql.slice(sql.indexOf(S7_END) + S7_END.length);
} else {
    // primeira vez: troca a seção 7 escrita à mão (do cabeçalho "7." até o cabeçalho "8.")
    const h7 = sql.indexOf('-- 7. DADOS EDITÁVEIS');
    const a = sql.lastIndexOf('-- ====', h7);
    const h8 = sql.indexOf('-- 8. DADOS INICIAIS');
    const b = sql.lastIndexOf('-- ====', h8);
    if (h7 < 0 || h8 < 0) throw new Error('Não achei as seções 7 e 8 no supabase_schema.sql');
    sql = sql.slice(0, a) + section7 + '\n\n' + sql.slice(b);
}

if (sql.includes(S9_START)) {
    sql = sql.slice(0, sql.indexOf(S9_START)) + section9 + sql.slice(sql.indexOf(S9_END) + S9_END.length);
} else {
    const n = sql.lastIndexOf('-- Recarrega o cache de schema do PostgREST');
    sql = sql.slice(0, n) + section9 + '\n\n' + sql.slice(n);
}

writeFileSync(sqlPath, sql.replace(/\n/g, '\r\n'));
console.log(`supabase_schema.sql atualizado: ${Object.keys(schema).length} tabelas wiki_*, ${defaults.pages.length} páginas, ${defaults.settings.length} configurações.`);
