import CryptoJS from 'crypto-js';

// Générer une clé AES aléatoire
export const generateAESKey = () => {
  return CryptoJS.lib.WordArray.random(256 / 8).toString();
};

// Chiffrer un message avec AES
export const encryptMessage = (message, secretKey) => {
  try {
    const encrypted = CryptoJS.AES.encrypt(message, secretKey).toString();
    return encrypted;
  } catch (error) {
    console.error('Encryption error:', error);
    return null;
  }
};

// Déchiffrer un message avec AES
export const decryptMessage = (encryptedMessage, secretKey) => {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedMessage, secretKey);
    const decrypted = bytes.toString(CryptoJS.enc.Utf8);
    return decrypted;
  } catch (error) {
    console.error('Decryption error:', error);
    return null;
  }
};

// Vérifier si un message est chiffré
export const isEncrypted = (message) => {
  try {
    // Vérification simple : les messages chiffrés commencent généralement par "U2FsdGVkX1"
    return message && message.startsWith('U2FsdGVkX1');
  } catch {
    return false;
  }
};