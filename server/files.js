import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { mayRead } from './file-access.js';

const extensions = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'application/pdf': '.pdf'
};

export function safeName(original, { type } = {}) {
    const displayName = String(original ?? '')
        .split(/[\\/]/)
        .pop()
        .replace(/["\x00-\x1f\x7f]/g, '_')
        .trim() || 'file';

    return {
        storedName: randomUUID() + (extensions[type] ?? '.bin'),
        displayName
    };
}

export function detectType(buffer) {
    if (!Buffer.isBuffer(buffer)) {
        return null;
    }

    if (
        buffer.subarray(0, 3)
            .equals(Buffer.from([255, 216, 255]))
    ) {
        return 'image/jpeg';
    }

    if (
        buffer.subarray(0, 8)
            .equals(Buffer.from([
                137, 80, 78, 71, 13, 10, 26, 10
            ]))
    ) {
        return 'image/png';
    }

    if (buffer.subarray(0, 5).toString() === '%PDF-') {
        return 'application/pdf';
    }

    if (
        buffer.subarray(0, 4).toString() === 'RIFF' &&
        buffer.subarray(8, 12).toString() === 'WEBP'
    ) {
        return 'image/webp';
    }

    return null;
}

export function checkFile({
    claimedType,
    fileName,
    content,
    maxBytes = 10 * 1024 * 1024
}) {
    const actual = detectType(content);
    const errors = [];

    if (!content?.length) {
        errors.push('fail on tühi');
    }

    if (content?.length > maxBytes) {
        errors.push('fail on liiga suur');
    }

    if (!actual) {
        errors.push('tundmatu failitüüp');
    }

    if (actual && claimedType && claimedType !== actual) {
        errors.push('tüüp ei klapi sisuga');
    }

    if (actual && fileName) {
        const ext = extname(fileName).toLowerCase();

        if (
            ext !== extensions[actual] &&
            !(actual === 'image/jpeg' && ext === '.jpeg')
        ) {
            errors.push('laiend ei klapi sisuga');
        }
    }

    return {
        ok: errors.length === 0,
        actual,
        errors
    };
}

export function accessDecision({ file, user }) {
    if (file.isPublic) {
        return {
            allow: true,
            code: 200,
            cache: 'public, max-age=31536000, immutable'
        };
    }

    const cache = 'private, no-store';

    if (!user) {
        return {
            allow: false,
            code: 401,
            cache
        };
    }

    if (!mayRead(user, file)) {
        return {
            allow: false,
            code: 403,
            cache
        };
    }

    return {
        allow: true,
        code: 200,
        cache
    };
}

export const STORES = {
    filesystem: {
        scales: false,
        backup: 'kettal olevad failid',
        download: 'server'
    },

    database: {
        scales: true,
        backup: 'andmebaasi varukoopia',
        download: 'server'
    },

    object_store: {
        scales: true,
        backup: 'versioonid ja varukoopiad',
        download: 'otse hoidlast'
    }
};

export function suggestStore({
    instances = 1,
    fileSizeMb = 0,
    needsTransaction = false
}) {
    if (needsTransaction && fileSizeMb <= 1) {
        return 'database';
    }

    if (instances > 1 || fileSizeMb >= 10) {
        return 'object_store';
    }

    return 'filesystem';
}