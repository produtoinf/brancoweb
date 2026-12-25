// Teste da prospecção no worker.js publicado: fonte automática, fim dos créditos do Serper, cota do Google e gasto do "achar telefone".
// Rodar:  node worker/test/busca.test.mjs      (Node 22+, sem instalar nada; nenhuma chamada sai para a internet)
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { novoD1 } from './d1.mjs';

const aqui = new URL('.', import.meta.url).pathname, fonte = readFileSync(join(aqui, '../worker.js'), 'utf8'), dir = mkdtempSync(join(tmpdir(), 'busca-'));
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
let falhou = 0, n = 0;
const ok = (nome, c) => { if (!c) falhou++; console.log(c ? '  ✓' : '  ✗', nome); };

// painel do repositório = painel embutido no worker
const linha = fonte.split('\n').find(l => l.startsWith('const PAINEL_HTML = '));
ok('worker.js tem o mesmo painel de admin/painel.html', JSON.parse(linha.slice(20).replace(/;$/, '')) === readFileSync(join(aqui, '../../admin/painel.html'), 'utf8'));

const lista = (p, k) => Array.from({ length: k }, (_, i) => p(i));
let pedidos = [], serperOk = false;
globalThis.fetch = async (u, o = {}) => { u = String(u); pedidos.push(u);
  if (u.includes('nominatim')) return Response.json([{ osm_type: 'relation', osm_id: 7, lat: -25.4, lon: -49.2, display_name: 'Curitiba, Paraná, Brasil' }]);
  if (u.includes('overpass')) return Response.json({ elements: [{ type: 'node', id: 1, lat: -25, lon: -49, tags: { name: 'Pizzaria Um', amenity: 'restaurant', 'contact:instagram': 'pizzaum' } }, { type: 'node', id: 2, lat: -25, lon: -49, tags: { name: 'Só no OSM', amenity: 'restaurant' } }] });
  if (u.includes('tomtom.com/search/2/geocode')) return Response.json({ results: [{ position: { lat: -25.4, lon: -49.2 } }] });
  if (u.includes('tomtom.com')) return Response.json({ results: [{ id: 'a', poi: { name: 'PIZZARIA UM', phone: '+55 41 99999-0001' }, address: { freeformAddress: 'Rua A' }, position: { lat: -25, lon: -49 } }, { id: 'b', poi: { name: 'Pizza Dois', phone: '+55 41 3333-0002' }, address: {}, position: { lat: -25, lon: -49 } }] });
  if (u.includes('places.googleapis.com')) return Response.json({ places: lista(i => ({ id: 'g' + i, displayName: { text: 'Google ' + i }, internationalPhoneNumber: '+55 41 98888-' + String(1000 + i) }), 20), nextPageToken: 'x' });
  if (u.includes('serper.dev')) return serperOk ? Response.json({ places: [{ title: 'Do Serper', phoneNumber: '(41) 97777-0001', cid: '9' }] }) : Response.json({ message: 'Not enough credits' }, { status: 400 });
  return new Response('', { status: 404 }); };

async function novo(chaves) { // worker e banco novos a cada cenário
  const arq = join(dir, `w${n++}.mjs`); writeFileSync(arq, fonte);
  const w = (await import(arq)).default, env = { DB: novoD1(), ADMIN_SENHA: 'teste-123', ...chaves }; pedidos = [];
  const chama = async (m, c, b, cookie) => { const r = await w.fetch(new Request('https://painel.teste' + c, { method: m, headers: { 'Content-Type': 'application/json', Origin: 'https://painel.teste', ...(cookie ? { Cookie: cookie } : {}) }, body: b ? JSON.stringify(b) : undefined }), env, { waitUntil() {}, passThroughOnException() {} });
    return { status: r.status, d: await r.json().catch(() => null), ck: (r.headers.get('Set-Cookie') || '').split(';')[0] }; };
  const { ck } = await chama('POST', '/api/login', { senha: 'teste-123' });
  return { env, busca: (f, extra = '') => chama('GET', '/api/prospeccao?nicho=pizzaria&cidade=Curitiba&estado=Paran%C3%A1&fonte=' + f + extra, null, ck), enriq: itens => chama('POST', '/api/prospeccao/enriquecer', { pais: 'Brasil', itens }, ck) };
}
const conta = s => pedidos.filter(u => u.includes(s)).length;

let s = await novo({ TOMTOM_KEY: 't' }), r = await s.busca('tomtom');
ok('TomTom traz o telefone', r.d.itens[0].telefone === '5541999990001' && r.d.itens[0].celular === true);
r = await s.busca('auto');
const um = r.d.itens.filter(x => /pizzaria um/i.test(x.nome));
ok('automática junta a mesma empresa e completa os dados', r.d.total === 3 && um.length === 1 && um[0].telefone === '5541999990001' && um[0].instagram === 'pizzaum');
ok('automática informa as fontes usadas', r.d.fontes.join() === 'tomtom,osm');

s = await novo({ TOMTOM_KEY: 't', SERPER_KEY: 's' }); r = await s.busca('serperMaps');
ok('Serper sem créditos continua nas fontes grátis, com aviso', r.status === 200 && r.d.total === 3 && /Serper acabaram/.test(r.d.aviso));
const antes = conta('serper.dev'); await s.busca('serperMaps');
ok('depois não insiste no Serper vazio', antes === 1 && conta('serper.dev') === 1);

serperOk = true; s = await novo({ SERPER_KEY: 's' }); r = await s.busca('auto');
ok('automática usa o Serper quando faltam telefones', r.d.itens.some(x => x.nome === 'Do Serper'));
pedidos = []; await s.enriq([{ id: 's:9', nome: 'Do Google' }, { id: 't:1', nome: 'Com fixo', telefone: '554133330002' }]);
ok('não gasta crédito com quem veio do Google ou já tem telefone', conta('serper.dev') === 0);
await s.enriq([{ id: 't:2', nome: 'Sem telefone' }]);
ok('sem telefone: 1 crédito só', conta('serper.dev') === 1);

s = await novo({ SERPER_KEY: 's', GOOGLE_PLACES_KEY: 'g', GOOGLE_LIMITE_MES: '4' }); r = await s.busca('auto');
ok('com telefones do Google não gasta Serper', r.d.total === 22 && conta('serper.dev') === 0);
r = await s.busca('google'); const parcial = r.status; r = await s.busca('google');
ok('Google para na cota do mês, sem gerar cobrança', conta('places.googleapis.com') === 4 && parcial === 200 && r.status === 502 && /cota/.test(r.d.erro));

console.log(falhou ? `\n${falhou} falha(s)` : '\ntudo certo'); process.exit(falhou ? 1 : 0);
