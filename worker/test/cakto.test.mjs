// Teste da cobrança pela Cakto no worker.js publicado: link de pagamento, webhook, renovação, atraso e cancelamento.
// Rodar:  node worker/test/cakto.test.mjs      (Node 22+; os webhooks são simulados, nada sai para a internet)
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { createHmac } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { novoD1 } from './d1.mjs';

const aqui = new URL('.', import.meta.url).pathname, arq = join(mkdtempSync(join(tmpdir(), 'cakto-')), 'w.mjs');
writeFileSync(arq, readFileSync(join(aqui, '../worker.js'), 'utf8'));
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const chamadas = [];
globalThis.fetch = async u => { u = String(u); chamadas.push(u); return u.includes('/token/') ? Response.json({ access_token: 't', expires_in: 3600 }) : Response.json({ status: 'canceled' }); };
const w = (await import(arq)).default, B = 'https://painel.teste', SEG = 'segredo-teste';
const env = { DB: novoD1(), ADMIN_SENHA: 'teste-123', CAKTO_WEBHOOK_SECRET: SEG, CAKTO_OFERTAS: '{"start_mensal":"of-sm","pro_mensal":"of-pm_15460","start_anual":"of-sa"}', CAKTO_CLIENT_ID: 'i', CAKTO_CLIENT_SECRET: 's' };
let falhou = 0; const ok = (n, c) => { if (!c) falhou++; process.stdout.write((c ? '  ✓ ' : '  ✗ ') + n + '\n'); };
console.log = () => {}; // esconde os e-mails simulados
const manda = async (m, c, corpo, h = {}) => { const r = await w.fetch(new Request(B + c, { method: m, headers: { 'Content-Type': 'application/json', Origin: B, ...h }, body: corpo }), env, { waitUntil() {}, passThroughOnException() {} });
  return { status: r.status, d: await r.clone().json().catch(() => null), ck: (r.headers.get('Set-Cookie') || '').split(';')[0] }; };

const { ck } = await manda('POST', '/api/conta/cadastro', JSON.stringify({ nome: 'Ana', empresa: 'Agência Ana', email: 'ana@exemplo.com', senha: 'Senha-forte-123' }));
const api = (m, c, b) => manda(m, c, b && JSON.stringify(b), { Cookie: ck });
const assin = async () => (await api('GET', '/api/assinatura')).d;
const hook = (evento, data, extra = {}) => manda('POST', '/webhook/cakto', JSON.stringify({ event: evento, secret: SEG, data, ...extra }));

{ const u = (await assin()).uso; ok('teste grátis: 30 empresas, válidas por 1 dia', u.limite === 30 && !u.testeAcabou && Math.abs(new Date(u.testeAte.replace(' ', 'T') + 'Z') - Date.now() - 864e5) < 6e4); }
ok('conta nova começa no teste e vê a cobrança configurada', (await assin()).uso.plano === 'teste' && (await assin()).configurado === true);
const link = (await api('POST', '/api/assinatura/criar', { plano: 'start', periodo: 'mensal' })).d.url, cb = new URL(link).searchParams.get('callback');
ok('gera o link de pagamento da oferta certa', link.startsWith('https://pay.cakto.com.br/of-sm?callback=') && !!cb);
ok('plano sem oferta cadastrada avisa', (await api('POST', '/api/assinatura/criar', { plano: 'agency', periodo: 'anual' })).status === 503);

const pedido = (id, x = {}) => ({ id, status: 'paid', amount: 29.9, paidAt: new Date().toISOString(), callback: cb, offer: { id: 'of-sm' }, customer: { email: 'ana@exemplo.com' }, subscription: { id: 'sub1' }, ...x });
ok('webhook com secret errado é recusado', (await hook('purchase_approved', pedido('p0'), { secret: 'errado' })).status === 401 && (await assin()).uso.plano === 'teste');
await hook('purchase_approved', pedido('p0', { status: 'waiting_payment' }));
ok('Pix gerado e não pago não libera', (await assin()).uso.plano === 'teste');
await hook('purchase_approved', pedido('p1'));
let a = await assin();
ok('pagamento aprovado libera o plano sozinho', a.uso.plano === 'start' && a.uso.limite === 200 && a.atual.status === 'ativa' && a.cobrancas[0].valor === 2990);
await hook('purchase_approved', pedido('p1'));
ok('webhook repetido não duplica a cobrança', (await assin()).cobrancas.length === 1);

const cru = JSON.stringify({ event: 'subscription_renewed', data: pedido('p2') }), ts = String(Math.floor(Date.now() / 1000));
const sig = 'v1=' + createHmac('sha256', SEG).update(ts + '.' + cru).digest('hex');
ok('renovação com assinatura HMAC é aceita', (await manda('POST', '/webhook/cakto', cru, { 'X-Cakto-Timestamp': ts, 'X-Cakto-Signature': sig })).status === 200 && (await assin()).cobrancas.length === 2);
await hook('subscription_late', pedido('p3', { status: 'refused' }));
ok('atraso trava a conta', (await assin()).contaStatus === 'inadimplente');
await hook('subscription_late_recovered', pedido('p4'));
ok('pagou o atraso, volta', (await assin()).contaStatus === 'ativa');
ok('cancelar no painel cancela na Cakto', (await api('POST', '/api/assinatura/cancelar')).status === 200 && chamadas.some(u => u.endsWith('/subscriptions/sub1/cancel/')));

// anual pago de uma vez (parcelado no cartão): sem assinatura na Cakto, vale 1 ano e acaba sozinho
const cb2 = new URL((await api('POST', '/api/assinatura/criar', { plano: 'start', periodo: 'anual' })).d.url).searchParams.get('callback');
await hook('purchase_approved', { id: 'p5', status: 'paid', amount: 358.8, paidAt: new Date().toISOString(), callback: cb2, offer: { id: 'of-sa' }, customer: { email: 'ana@exemplo.com' }, subscription: null });
a = await assin(); const dias = (new Date(a.atual.proximo_pagamento.replace(' ', 'T') + 'Z') - Date.now()) / 864e5;
ok('anual parcelado libera por 1 ano', a.uso.plano === 'start' && a.atual.periodo === 'anual' && Math.round(dias) === 365);
env.DB._db.exec("UPDATE assinaturas SET proximo_pagamento = datetime('now','-1 hour') WHERE status = 'ativa'");
a = await assin();
ok('depois de 1 ano o acesso acaba sozinho', a.uso.plano === 'teste' && a.uso.testeAcabou === true && (await api('GET', '/api/prospeccao?nicho=pizzaria&cidade=Curitiba&fonte=osm')).status !== 200);

await hook('purchase_approved', { id: 'p6', status: 'paid', amount: 59.9, paidAt: new Date().toISOString(), offer: { id: 'of-pm' }, customer: { email: 'ana@exemplo.com' }, subscription: { id: 'sub2' } });
ok('link direto (sem passar pelo painel) acha a conta pelo e-mail e o plano pela oferta', (await assin()).uso.plano === 'pro');

process.stdout.write(falhou ? `\n${falhou} falha(s)\n` : '\ntudo certo\n'); process.exit(falhou ? 1 : 0);
