import argon2 from "argon2";
export async function hashPassword(plainText) {
    return argon2.hash(plainText, { type: argon2.argon2id });
}
export async function verifyPassword(plainText, hash) {
    try {
        return await argon2.verify(hash, plainText);
    }
    catch {
        return false;
    }
}
