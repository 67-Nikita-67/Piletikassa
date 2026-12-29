import { randomBytes } from 'node:crypto';
import { lookup as dnsLookup } from 'node:dns/promises';
import { isIP, BlockList } from 'node:net';

import {
    makeCsrfToken,
    checkCsrfToken
} from '../materials/csrf-token.js';

export { makeCsrfToken, checkCsrfToken };

export function sameSiteEnough({ method, sameSite }) {
    const verb = method.toUpperCase();

    if (verb === 'GET' && sameSite === 'Lax') {
        return {
            enough: false,
            reason: 'GET ei tohi olekut muuta'
        };
    }

    return {
        enough: sameSite === 'Strict' || sameSite === 'Lax',
        reason: 'SameSite piirab võõralt saidilt saadetud küpsiseid'
    };
}

export function makeSecretRing({
    periodMs = 86400000,
    now = Date.now
} = {}) {
    let current = randomBytes(32);

/** @type {typeof current | null} */
let previous = null;

let changed = now();

    function rotate() {
        const elapsed = Math.floor(
            (now() - changed) / periodMs
        );

        if (elapsed < 1) {
            return;
        }

        previous = elapsed === 1 ? current : null;
        current = randomBytes(32);
        changed += elapsed * periodMs;
    }

    return {
        makeToken(sessionId) {
            rotate();
            return makeCsrfToken(sessionId, current);
        },

        checkToken(token, sessionId) {
            rotate();

            if (checkCsrfToken(token, sessionId, current)) {
                return true;
            }

            return previous !== null
                && checkCsrfToken(token, sessionId, previous);
        }
    };
}

export function needsCsrfToken(method) {
    return !['GET', 'HEAD', 'OPTIONS']
        .includes(String(method).toUpperCase());
}

// Tahtlikult puudulik näide. Mitte kasutada päris rakenduses.
export function denyList(value) {
    const blocked = ['<script>', '../'];

    return !blocked.some(
        part => String(value).includes(part)
    );
}

export const BYPASSES = [
    {
        input: '<ScRiPt>',
        why: 'Suur- ja väiketähtede erinevus'
    },
    {
        input: '<script type="text/plain">',
        why: 'Täiendavad atribuudid muudavad sõne kuju'
    },
    {
        input: '..%2f',
        why: 'URL kodeering'
    },
    {
        input: '<img>',
        why: 'Teine HTML element'
    }
];

export const NORMALISATION = [
    'Unicode NFC',
    'Tühikute eemaldamine',
    'Tüübi teisendamine',
    'Piiride kontroll'
];

/**
 * @param {Record<string, any>} body
 * @param {Record<string, {
 *   type: string,
 *   required?: boolean,
 *   maxLength?: number,
 *   min?: number,
 *   max?: number,
 *   allowed?: string[]
 * }>} schema
 */

export function validate(body, schema) {
    const clean = {};
    const errors = [];

    for (const [key, rule] of Object.entries(schema)) {
        let value = Object.hasOwn(body ?? {}, key)
            ? body[key]
            : undefined;

        if (value === undefined || value === null) {
            if (rule.required) {
                errors.push(`${key}: kohustuslik`);
            }

            continue;
        }

        if (rule.type === 'string') {
            if (typeof value !== 'string') {
                errors.push(`${key}: vale tüüp`);
                continue;
            }

            value = value.normalize('NFC').trim();

            if (rule.required && value.length === 0) {
                errors.push(`${key}: tühi`);
                continue;
            }

            if (rule.maxLength !== undefined &&
                value.length > rule.maxLength) {
                errors.push(`${key}: liiga pikk`);
                continue;
            }
        }

        if (rule.type === 'number') {
            if (typeof value === 'string' && value.trim() !== '') {
                value = Number(value.trim());
            }

            if (typeof value !== 'number' ||
                !Number.isFinite(value)) {
                errors.push(`${key}: pole arv`);
                continue;
            }

            if (rule.min !== undefined && value < rule.min) {
                errors.push(`${key}: liiga väike`);
                continue;
            }

            if (rule.max !== undefined && value > rule.max) {
                errors.push(`${key}: liiga suur`);
                continue;
            }
        }

        if (rule.allowed && !rule.allowed.includes(value)) {
            errors.push(`${key}: lubamatu väärtus`);
            continue;
        }

        clean[key] = value;
    }

    return {
        ok: errors.length === 0,
        clean,
        errors
    };
}

const blocked = new BlockList();

for (const [address, prefix] of [
    ['0.0.0.0', 8],
    ['10.0.0.0', 8],
    ['100.64.0.0', 10],
    ['127.0.0.0', 8],
    ['169.254.0.0', 16],
    ['172.16.0.0', 12],
    ['192.168.0.0', 16],
    ['224.0.0.0', 4],
    ['240.0.0.0', 4]
]) {
    blocked.addSubnet(String(address), Number(prefix), 'ipv4');
}

blocked.addSubnet('::', 128, 'ipv6');
blocked.addSubnet('::1', 128, 'ipv6');
blocked.addSubnet('fc00::', 7, 'ipv6');
blocked.addSubnet('fe80::', 10, 'ipv6');
blocked.addSubnet('ff00::', 8, 'ipv6');

export function isPrivateAddress(address) {
    const version = isIP(address);

    if (!version) {
        return true;
    }

    return blocked.check(
        address,
        version === 4 ? 'ipv4' : 'ipv6'
    );
}

export async function isAllowedExternalUrl(
    value,
    { lookup = dnsLookup } = {}
) {
    try {
        const url = new URL(value);

        if (!['http:', 'https:'].includes(url.protocol)) {
            return { ok: false, reason: 'Vale skeem' };
        }

        if (url.username || url.password) {
            return { ok: false, reason: 'URL sisaldab kasutajaandmeid' };
        }

        const host = url.hostname.replace(/^\[|\]$/g, '');

        const addresses = isIP(host)
            ? [{ address: host }]
            : await lookup(host, { all: true });

        if (!addresses.length) {
            return { ok: false, reason: 'Aadress puudub' };
        }

        if (addresses.some(row => isPrivateAddress(row.address))) {
            return {
                ok: false,
                reason: 'Sisevõrgu või piiratud aadress'
            };
        }

        return {
            ok: true,
            address: addresses[0].address
        };

    } catch {
        return {
            ok: false,
            reason: 'Vigane URL või DNS viga'
        };
    }
}