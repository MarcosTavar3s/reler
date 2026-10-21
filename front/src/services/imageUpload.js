import { auth } from './firebase';
import { API_BASE_URL } from './apiBaseUrl.js';

export const usesCloudinary = import.meta.env.VITE_IMAGE_UPLOAD_PROVIDER === 'cloudinary';

export async function uploadImage(file, uid, kind) {
  if (!auth.currentUser || auth.currentUser.uid !== uid) throw new Error('Sua sessão expirou. Entre novamente para enviar a imagem.');
  const token = await auth.currentUser.getIdToken();
  let response;
  try {
    response = await fetch(`${API_BASE_URL}/uploads/${kind}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': file.type },
      body: file,
    });
  } catch {
    throw new Error('Não foi possível enviar a imagem. Aguarde a API iniciar e tente novamente.');
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.url) throw new Error(result?.error?.message || 'Não foi possível enviar a imagem. Tente novamente.');
  return result.url;
}
