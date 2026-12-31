// Cofre local para criptografia de chaves de API próprias do usuário (BYOK).
// Usa exclusivamente o módulo nativo node:crypto (AES-256-GCM com IV aleatório de 12 bytes
// e tag de autenticação de 16 bytes). Nunca registra ou retorna chaves em texto puro.

import crypto from 'node:crypto';

const ALGORITMO = 'aes-256-gcm';
const TAMANHO_IV = 12;

function derivarChave(secret) {
  const raw = String(secret || '').trim();
  if (raw.length < 16) {
    throw new Error('BYOK_VAULT_SECRET deve ter pelo menos 16 caracteres.');
  }
  return crypto.createHash('sha256').update(raw, 'utf8').digest();
}

export function mascararChaveApi(chave = '') {
  const limpo = String(chave || '').trim();
  if (!limpo) return '';
  if (limpo.length <= 8) return '****';
  return `${limpo.slice(0, 3)}...${limpo.slice(-4)}`;
}

export function criptografarChaveByok(valorPlano, secret = process.env.BYOK_VAULT_SECRET) {
  const texto = String(valorPlano || '').trim();
  if (!texto) {
    throw new Error('Chave de API vazia não pode ser criptografada.');
  }
  const key = derivarChave(secret);
  const iv = crypto.randomBytes(TAMANHO_IV);
  const cipher = crypto.createCipheriv(ALGORITMO, key, iv);
  const encrypted = Buffer.concat([cipher.update(texto, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    encryptedKey: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    mascara: mascararChaveApi(texto)
  };
}

export function descriptografarChaveByok(payload = {}, secret = process.env.BYOK_VAULT_SECRET) {
  const { encryptedKey, iv, tag } = payload || {};
  if (!encryptedKey || !iv || !tag) {
    throw new Error('Payload criptografado incompleto.');
  }
  const key = derivarChave(secret);
  const decipher = crypto.createDecipheriv(ALGORITMO, key, Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encryptedKey, 'base64')),
    decipher.final()
  ]);
  return decrypted.toString('utf8');
}
