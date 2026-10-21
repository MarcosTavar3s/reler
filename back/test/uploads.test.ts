import { afterEach, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { buildApp } from '../src/app.js';
import { createCloudinaryUploads, imageUserKey, isOwnCloudinaryAvatar } from '../src/uploads/cloudinary.js';
import { MAX_IMAGE_BYTES } from '../src/uploads/routes.js';

const user = { uid: 'reader-1', email: 'reader@example.com', emailVerified: true, displayName: 'Leitor', photoURL: null };
const headers = { authorization: 'Bearer valid', 'content-type': 'image/jpeg' };
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
const avatarUrl = (uid = user.uid, cloud = 'reler-cloud') => `https://res.cloudinary.com/${cloud}/image/upload/v123/reler/users/${imageUserKey(uid)}/avatars/avatar.jpg`;
const apps: ReturnType<typeof buildApp>[] = [];

function setup({ verified = true, disabled = false, configured = true } = {}) {
  const upload = vi.fn(async () => avatarUrl());
  const updateProfile = vi.fn(async (_uid, data) => data);
  const app = buildApp({ verifyIdToken: async () => ({ ...user, emailVerified: verified, disabled }), ensureProfile: vi.fn(), updateProfile }, {
    imageUploads: configured ? { cloudName: 'reler-cloud', upload } : undefined,
  });
  apps.push(app);
  return { app, upload, updateProfile };
}

afterEach(async () => { await Promise.all(apps.splice(0).map(app => app.close())); });

describe('upload autenticado de imagens', () => {
  it('não envia nada sem sessão, com conta não verificada ou bloqueada', async () => {
    for (const [options, auth, status] of [[{}, false, 401], [{ verified: false }, true, 403], [{ disabled: true }, true, 403]] as const) {
      const { app, upload } = setup(options);
      const response = await app.inject({ method: 'POST', url: '/uploads/avatar', headers: auth ? headers : { 'content-type': 'image/jpeg' }, payload: jpeg });
      expect(response.statusCode).toBe(status);
      expect(upload).not.toHaveBeenCalled();
    }
  });
  it('usa o UID do token para enviar e retorna somente a URL pública', async () => {
    const { app, upload } = setup();
    const response = await app.inject({ method: 'POST', url: '/uploads/book', headers, payload: jpeg });
    expect(response.statusCode).toBe(200);
    expect(upload).toHaveBeenCalledWith(user.uid, 'book', jpeg, 'image/jpeg');
    expect(response.json()).toEqual({ url: avatarUrl() });
    expect(response.headers['cache-control']).toBe('no-store');
  });
  it('recusa tipo falso, SVG, imagem vazia e arquivo maior que o limite antes de enviar', async () => {
    const { app, upload } = setup();
    for (const payload of [Buffer.from('imagem falsa'), Buffer.alloc(0), Buffer.alloc(MAX_IMAGE_BYTES + 1)]) {
      const response = await app.inject({ method: 'POST', url: '/uploads/avatar', headers, payload });
      expect(response.statusCode).toBeGreaterThanOrEqual(400);
      expect(response.statusCode).toBeLessThan(500);
    }
    expect((await app.inject({ method: 'POST', url: '/uploads/avatar', headers: { ...headers, 'content-type': 'image/svg+xml' }, payload: '<svg/>' })).statusCode).toBe(415);
    expect(upload).not.toHaveBeenCalled();
  });
  it('limita envios por usuário e informa Cloudinary não configurado', async () => {
    const { app, upload } = setup();
    for (let count = 0; count < 10; count++) await app.inject({ method: 'POST', url: '/uploads/book', headers, payload: jpeg });
    expect((await app.inject({ method: 'POST', url: '/uploads/book', headers, payload: jpeg })).statusCode).toBe(429);
    expect(upload).toHaveBeenCalledTimes(10);
    const missing = setup({ configured: false });
    expect((await missing.app.inject({ method: 'POST', url: '/uploads/book', headers, payload: jpeg })).statusCode).toBe(503);
  });
  it('o perfil aceita o próprio avatar, recusando outro usuário ou outra conta Cloudinary', async () => {
    const { app, updateProfile } = setup();
    for (const photoURL of [avatarUrl('another-user'), avatarUrl(user.uid, 'another-cloud')]) {
      expect((await app.inject({ method: 'PATCH', url: '/auth/profile', headers: { authorization: headers.authorization }, payload: { photoURL } })).statusCode).toBe(400);
    }
    expect(updateProfile).not.toHaveBeenCalled();
    expect((await app.inject({ method: 'PATCH', url: '/auth/profile', headers: { authorization: headers.authorization }, payload: { photoURL: avatarUrl() } })).statusCode).toBe(200);
  });
});

describe('integração Cloudinary', () => {
  it('assina no servidor e fixa o caminho do avatar ao usuário autenticado', async () => {
    const fetcher = vi.fn(async (_url, init) => {
      const form = init!.body as FormData;
      const publicId = `reler/users/${imageUserKey(user.uid)}/avatars/avatar`;
      expect(form.get('public_id')).toBe(publicId);
      const params = ['allowed_formats', 'invalidate', 'overwrite', 'public_id', 'timestamp'].map(key => `${key}=${form.get(key)}`).join('&');
      expect(form.get('signature')).toBe(createHash('sha256').update(params + 'server-secret').digest('hex'));
      expect(form.has('api_secret')).toBe(false);
      return new Response(JSON.stringify({ secure_url: avatarUrl(), public_id: publicId }), { status: 200 });
    }) as unknown as typeof fetch;
    const images = createCloudinaryUploads({ cloudName: 'reler-cloud', apiKey: 'public-key', apiSecret: 'server-secret' }, fetcher);
    expect(await images.upload(user.uid, 'avatar', jpeg, 'image/jpeg')).toBe(avatarUrl());
    expect(isOwnCloudinaryAvatar(avatarUrl(), 'reler-cloud', user.uid)).toBe(true);
    expect(isOwnCloudinaryAvatar(avatarUrl().replace('https:', 'http:'), 'reler-cloud', user.uid)).toBe(false);
  });
  it('retorna erro seguro quando o provedor falha', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ error: { message: 'internal provider data' } }), { status: 401 })) as unknown as typeof fetch;
    const images = createCloudinaryUploads({ cloudName: 'reler-cloud', apiKey: 'key', apiSecret: 'secret' }, fetcher);
    await expect(images.upload(user.uid, 'book', jpeg, 'image/jpeg')).rejects.toMatchObject({ statusCode: 502, code: 'IMAGE_UPLOAD_FAILED' });
  });
});
