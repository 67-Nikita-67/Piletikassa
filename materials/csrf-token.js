import {
    randomBytes,
    createHmac,
    timingSafeEqual
} from 'node:crypto';

export function makeCsrfToken(sessionId, secret) {
    const nonce = randomBytes(16).toString('base64url');

    const signature = createHmac('sha256', secret)
        .update(`${sessionId}.${nonce}`)
        .digest('base64url');

    return `${nonce}.${signature}`;
}

export function checkCsrfToken(token, sessionId, secret) {
    const parts = String(token ?? '').split('.');

    if (parts.length !== 2) {
        return false;
    }

    const [nonce, signature] = parts;

    if (!/^[\w-]{22}$/.test(nonce)) {
        return false;
    }

    const expected = createHmac('sha256', secret)
        .update(`${sessionId}.${nonce}`)
        .digest('base64url');

    const a = Buffer.from(signature);
    const b = Buffer.from(expected);

    return a.length === b.length && timingSafeEqual(a, b);
}