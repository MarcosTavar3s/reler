import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from './firebase';
import { uploadImage, usesCloudinary } from './imageUpload.js';

const MAX_AVATAR_BYTES = 4 * 1024 * 1024;
const MAX_AVATAR_PIXELS = 16_000_000;

const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function hasExpectedSignature(bytes, type) {
  if (type === 'image/jpeg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  if (type === 'image/png') {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }

  return (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  );
}

/**
 * Faz verificações antes do envio. A API de imagens também valida tamanho e
 * formato; estas validações evitam processar arquivos suspeitos na UI.
 */
export async function validateAvatarImage(file) {
  if (!file || !(file instanceof File)) {
    throw new Error('Selecione uma imagem para continuar.');
  }

  if (!Object.hasOwn(ALLOWED_IMAGE_TYPES, file.type)) {
    throw new Error('Use uma imagem JPG, PNG ou WebP. SVG e outros formatos não são aceitos.');
  }

  if (file.size === 0 || file.size > MAX_AVATAR_BYTES) {
    throw new Error('A imagem deve ter no máximo 4 MB.');
  }

  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (!hasExpectedSignature(bytes, file.type)) {
    throw new Error('O conteúdo do arquivo não corresponde ao formato informado.');
  }

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
    if (!bitmap.width || !bitmap.height || bitmap.width * bitmap.height > MAX_AVATAR_PIXELS) {
      throw new Error('Use uma imagem com até 16 megapixels.');
    }
  } catch (error) {
    if (error.message === 'Use uma imagem com até 16 megapixels.') throw error;
    throw new Error('Não foi possível ler esta imagem. Escolha outro arquivo.');
  } finally {
    bitmap?.close();
  }

  return ALLOWED_IMAGE_TYPES[file.type];
}

export async function uploadAvatar(file, userId) {
  const extension = await validateAvatarImage(file);
  if (usesCloudinary) return uploadImage(file, userId, 'avatar');
  const avatarRef = ref(storage, `avatars/${userId}/avatar.${extension}`);

  await uploadBytes(avatarRef, file, {
    contentType: file.type,
    cacheControl: 'public,max-age=86400',
  });

  return getDownloadURL(avatarRef);
}
