import { createHash, randomUUID } from 'node:crypto';
import { AppError } from '../errors.js';

export type ImageKind = 'avatar' | 'book';
export interface ImageUploadService {
  cloudName: string;
  upload: (uid: string, kind: ImageKind, image: Buffer, contentType: string) => Promise<string>;
}

export const imageUserKey = (uid: string) => createHash('sha256').update(uid).digest('hex');

export function isOwnCloudinaryAvatar(value: string, cloudName: string, uid: string) {
  try {
    const url = new URL(value);
    const prefix = `/${cloudName}/image/upload/`;
    const asset = url.pathname.slice(prefix.length).replace(/^v\d+\//, '');
    return url.protocol === 'https:' && url.hostname === 'res.cloudinary.com'
      && !url.username && !url.password && !url.port && !url.search && !url.hash
      && url.pathname.startsWith(prefix)
      && ['jpg', 'png', 'webp'].some(extension => asset === `reler/users/${imageUserKey(uid)}/avatars/avatar.${extension}`);
  } catch { return false; }
}

export function createCloudinaryUploads(
  credentials: { cloudName: string; apiKey: string; apiSecret: string },
  fetcher: typeof fetch = fetch,
): ImageUploadService {
  return {
    cloudName: credentials.cloudName,
    async upload(uid, kind, image, contentType) {
      const publicId = `reler/users/${imageUserKey(uid)}/${kind === 'avatar' ? 'avatars/avatar' : `books/${randomUUID()}`}`;
      const params: Record<string, string> = {
        allowed_formats: 'jpg,png,webp',
        invalidate: 'true',
        overwrite: kind === 'avatar' ? 'true' : 'false',
        public_id: publicId,
        timestamp: String(Math.floor(Date.now() / 1000)),
      };
      const signatureInput = Object.keys(params).sort().map(key => `${key}=${params[key]}`).join('&');
      const signature = createHash('sha256').update(signatureInput + credentials.apiSecret).digest('hex');
      const form = new FormData();
      for (const [key, value] of Object.entries(params)) form.set(key, value);
      form.set('api_key', credentials.apiKey);
      form.set('signature', signature);
      form.set('file', new Blob([new Uint8Array(image)], { type: contentType }), 'image');
      let response;
      try {
        response = await fetcher(`https://api.cloudinary.com/v1_1/${credentials.cloudName}/image/upload`, {
          method: 'POST', body: form, signal: AbortSignal.timeout(30_000),
        });
      } catch {
        throw new AppError(502, 'IMAGE_UPLOAD_FAILED', 'Não foi possível enviar a imagem. Tente novamente.');
      }
      const result = await response.json().catch(() => null) as { secure_url?: string; public_id?: string; format?: string; width?: number; height?: number } | null;
      if (!response.ok || !result?.secure_url || result.public_id !== publicId) {
        throw new AppError(502, 'IMAGE_UPLOAD_FAILED', 'O serviço de imagens não concluiu o envio. Tente novamente.');
      }
      const url = new URL(result.secure_url);
      if (url.protocol !== 'https:' || url.hostname !== 'res.cloudinary.com' || !url.pathname.startsWith(`/${credentials.cloudName}/image/upload/`)) {
        throw new AppError(502, 'IMAGE_UPLOAD_FAILED', 'O serviço de imagens retornou uma URL inválida.');
      }
      return result.secure_url;
    },
  };
}
