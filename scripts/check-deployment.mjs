import assert from 'node:assert/strict';

const args = process.argv.slice(2);
function origin(flag) {
  const value = args[args.indexOf(flag) + 1];
  if (!args.includes(flag) || !value) throw new Error(`Informe ${flag} com a URL HTTPS pública.`);
  const url = new URL(value);
  assert.equal(url.protocol, 'https:', `${flag} deve usar HTTPS.`);
  return url.origin;
}

try {
  const web = origin('--web');
  const api = origin('--api');
  const request = (url, options = {}) => fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(90_000) });
  console.log('Verificando a API; a primeira chamada pode aguardar a inicialização do Render.');
  const health = await request(`${api}/health`);
  assert.equal(health.status, 200, '/health não respondeu 200.');
  assert.equal((await health.json()).status, 'ok', '/health retornou uma resposta inesperada.');
  const cors = await request(`${api}/auth/me`, { method: 'OPTIONS', headers: { Origin: web, 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization' } });
  assert.ok(cors.ok, 'O preflight CORS falhou.');
  assert.equal(cors.headers.get('access-control-allow-origin'), web, 'WEB_ORIGIN não corresponde ao domínio da Vercel.');
  for (const path of ['/auth/me', '/uploads/avatar']) {
    const response = await request(`${api}${path}`, { method: path.startsWith('/uploads') ? 'POST' : 'GET' });
    assert.equal(response.status, 401, `${path} deveria exigir autenticação.`);
    assert.equal(response.headers.get('cache-control'), 'no-store', `${path} não deve permitir cache.`);
  }
  const page = await request(web);
  assert.equal(page.status, 200, 'O frontend não respondeu 200.');
  assert.match(page.headers.get('content-type') ?? '', /text\/html/, 'O frontend não retornou HTML.');
  assert.match(await page.text(), /<script[^>]+type="module"/, 'O frontend não contém o bundle Vite esperado.');
  console.log('OK: frontend, saúde da API, CORS e proteção de perfil/upload. Valide login e upload reais no navegador.');
} catch (error) {
  console.error(`Falha na validação: ${error.message}`);
  process.exitCode = 1;
}
