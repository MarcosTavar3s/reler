import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import type { AuthenticatedUser } from '../src/auth/types.js';

const reader: AuthenticatedUser = { uid: 'reader', email: 'reader@example.test', emailVerified: true, displayName: 'Leitor', photoURL: null };
const apps: ReturnType<typeof buildApp>[] = [];
const headers = { authorization: 'Bearer test-token' };
function fixture(user = reader) {
  const service = {
    overview: vi.fn(async () => ({ users: 12, books: 10, swaps: 5, disputes: 1 })),
    users: vi.fn(async () => ({ items: [], nextCursor: null })),
    incidents: vi.fn(async () => ({ items: [], nextCursor: null })),
    adjustCredits: vi.fn(async () => ({ ...reader, credits: 3 })),
    setAccountDisabled: vi.fn(async () => ({ ...reader, disabled: true })),
    history: vi.fn(async () => ({ items: [], nextCursor: null })),
  };
  const resolve = vi.fn();
  const updateProfile = vi.fn(async (_uid, data) => ({ ...reader, ...data, admin: true }));
  const app = buildApp({
    verifyIdToken: vi.fn(async token => { if (token === 'bad') throw Error(); return user; }),
    // Um campo admin no perfil não pode conceder acesso.
    ensureProfile: vi.fn(async () => ({ ...reader, credits: 1, admin: true, moderator: true })),
    updateProfile,
  }, undefined, undefined, { admin: service, swaps: { resolve } as never });
  apps.push(app);
  return { app, service, resolve, updateProfile };
}
afterEach(async () => { await Promise.all(apps.splice(0).map(app => app.close())); });

describe('permissões administrativas', () => {
  it('bloqueia todas as operações de uma conta desativada, mesmo com claim admin', async () => {
    const { app, service } = fixture({ ...reader, admin: true, disabled: true });
    for (const url of ['/auth/me', '/admin/overview', '/admin/users/target/history']) {
      const response = await app.inject({ url, headers });
      expect(response.statusCode).toBe(403);
      expect(response.json().error.code).toBe('ACCOUNT_DISABLED');
    }
    expect(service.overview).not.toHaveBeenCalled();
  });
  for (const resource of ['credits', 'account']) {
    it(`somente admin pode alterar ${resource} de outra conta`, async () => {
      const payload = { requestId: '10000000-0000-4000-8000-000000000001', reason: 'Motivo administrativo', amount: 2, disabled: true, admin: true };
      for (const account of [reader, { ...reader, moderator: true }, { ...reader, admin: true, emailVerified: false }]) {
        const { app, service } = fixture(account);
        expect((await app.inject({ method: 'POST', url: '/admin/users/target/' + resource, headers, payload })).statusCode).toBe(403);
        expect(service.adjustCredits).not.toHaveBeenCalled(); expect(service.setAccountDisabled).not.toHaveBeenCalled();
      }
      expect((await fixture().app.inject({ method: 'POST', url: '/admin/users/target/' + resource, payload })).statusCode).toBe(401);
    });
  }
  it('valida ajustes e usa o admin do token para a auditoria', async () => {
    const { app, service } = fixture({ ...reader, admin: true });
    const payload = { requestId: '10000000-0000-4000-8000-000000000001', reason: '  Correção de crédito  ', amount: -2, adminId: 'forjado', credits: 999 };
    expect((await app.inject({ method: 'POST', url: '/admin/users/target/credits', headers, payload })).statusCode).toBe(200);
    expect(service.adjustCredits).toHaveBeenCalledWith(reader.uid, 'target', { requestId: payload.requestId, reason: 'Correção de crédito', amount: -2 });
    for (const changes of [{ amount: 0 }, { amount: 1.5 }, { amount: 1000001 }, { amount: '2' }, { reason: '  ' }, { requestId: 'invalid' }]) {
      expect((await app.inject({ method: 'POST', url: '/admin/users/target/credits', headers, payload: { ...payload, ...changes } })).statusCode).toBe(400);
    }
    expect(service.adjustCredits).toHaveBeenCalledTimes(1);
  });
  it('valida o bloqueio e protege o histórico', async () => {
    const { app, service } = fixture({ ...reader, admin: true });
    const payload = { requestId: '10000000-0000-4000-8000-000000000002', reason: 'Violação das regras', disabled: true };
    expect((await app.inject({ method: 'POST', url: '/admin/users/target/account', headers, payload })).statusCode).toBe(200);
    expect(service.setAccountDisabled).toHaveBeenCalledWith(reader.uid, 'target', payload);
    expect((await app.inject({ method: 'POST', url: '/admin/users/target/account', headers, payload: { ...payload, disabled: 'false' } })).statusCode).toBe(400);
    expect((await fixture().app.inject({ url: '/admin/users/target/history', headers })).statusCode).toBe(403);
    expect((await app.inject({ url: '/admin/users/target/history?cursor=last-action', headers })).statusCode).toBe(200);
    expect(service.history).toHaveBeenCalledWith('target', 'last-action');
  });
  for (const path of ['/admin/overview', '/admin/users', '/admin/incidents']) {
    it(`protege ${path} de anônimos, tokens inválidos, leitores e moderadores`, async () => {
      const { app, service } = fixture();
      expect((await app.inject({ url: path })).statusCode).toBe(401);
      expect((await app.inject({ url: path, headers: { authorization: 'Bearer bad' } })).statusCode).toBe(401);
      expect((await app.inject({ url: path, headers })).statusCode).toBe(403);
      const moderator = fixture({ ...reader, moderator: true });
      expect((await moderator.app.inject({ url: path, headers })).statusCode).toBe(403);
      expect(service.overview).not.toHaveBeenCalled();
      expect(service.users).not.toHaveBeenCalled();
      expect(service.incidents).not.toHaveBeenCalled();
    });
    it(`exige e-mail verificado mesmo para admin em ${path}`, async () => {
      const { app } = fixture({ ...reader, admin: true, emailVerified: false });
      expect((await app.inject({ url: path, headers })).statusCode).toBe(403);
    });
  }
  it('permite indicadores e paginação ao administrador', async () => {
    const { app, service } = fixture({ ...reader, admin: true });
    const overview = await app.inject({ url: '/admin/overview', headers });
    expect(overview.statusCode).toBe(200);
    expect(overview.json().overview.users).toBe(12);
    for (const path of ['users', 'incidents'] as const) {
      expect((await app.inject({ url: '/admin/' + path + '?cursor=last-user', headers })).statusCode).toBe(200);
      expect(service[path]).toHaveBeenCalledWith('last-user');
      expect((await app.inject({ url: '/admin/' + path + '?cursor=bad%2Fpath', headers })).statusCode).toBe(400);
    }
  });
  it('não confia em permissões gravadas no perfil ou enviadas pelo cliente', async () => {
    const { app, updateProfile } = fixture();
    const profile = await app.inject({ url: '/auth/me', headers });
    expect(profile.json().user).toMatchObject({ admin: false, moderator: false });
    const response = await app.inject({ method: 'PATCH', url: '/auth/profile', headers,
      payload: { displayName: 'Leitor', role: 'admin', admin: true, moderator: true, isAdmin: true } });
    expect(response.json().user.admin).toBe(false);
    expect(updateProfile).toHaveBeenCalledWith(reader.uid, { displayName: 'Leitor', role: 'admin' });
    expect((await app.inject({ url: '/admin/users', headers })).statusCode).toBe(403);
  });
  it('retorna as permissões do token no perfil e permite resolver incidente', async () => {
    const { app, resolve } = fixture({ ...reader, admin: true });
    expect((await app.inject({ url: '/auth/me', headers })).json().user).toMatchObject({ admin: true, moderator: true });
    const response = await app.inject({ method: 'POST', url: '/swaps/swap-1/incidents/resolve', headers,
      payload: { action: 'cancel', reason: 'Cancelamento acordado entre os participantes' } });
    expect(response.statusCode).toBe(200);
    expect(resolve).toHaveBeenCalledWith(reader.uid, 'swap-1', 'cancel', 'Cancelamento acordado entre os participantes');
  });
});
