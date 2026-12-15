import { PersistedState } from "runed";

type EncryptedKey = {
  salt: number[];
  iv: number[];
  ciphertext: number[];
};

export const savedOpenRouterKey = new PersistedState<EncryptedKey | null>(
  "form-builder-openrouter-key-v1",
  null,
  { storage: "local", syncTabs: false },
);

const encoder = new TextEncoder();

async function deriveKey(passphrase: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey(
    "raw", encoder.encode(passphrase), "PBKDF2", false, ["deriveKey"],
  );

  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600_000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptKey(apiKey: string, passphrase: string): Promise<EncryptedKey> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(apiKey));

  return { salt: [...salt], iv: [...iv], ciphertext: [...new Uint8Array(ciphertext)] };
}

export async function decryptKey(saved: EncryptedKey, passphrase: string): Promise<string> {
  const key = await deriveKey(passphrase, Uint8Array.from(saved.salt));
  const bytes = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: Uint8Array.from(saved.iv) },
    key,
    Uint8Array.from(saved.ciphertext),
  );

  return new TextDecoder().decode(bytes);
}
