import { HEADERS, REMOVE } from '../materials/headers-table.js';

export { HEADERS, REMOVE };

export function securityHeaders({
    csp = "default-src 'self'; object-src 'none'; frame-ancestors 'none'",
    hstsSeconds = 31536000
} = {}) {
    return {
        'Content-Security-Policy': csp,

        'Strict-Transport-Security':
            `max-age=${hstsSeconds}; includeSubDomains`,

        'X-Content-Type-Options': 'nosniff',

        'Referrer-Policy':
            'strict-origin-when-cross-origin',

        'Permissions-Policy':
            'camera=(), microphone=(), geolocation=()',

        'X-Frame-Options': 'DENY'
    };
}

export function gradeHeaders(headers) {
    const names = Object.keys(headers)
        .map(name => name.toLowerCase());

    const missing = Object.keys(HEADERS).filter(
        name => !names.includes(name.toLowerCase())
    );

    const tooMuch = REMOVE.filter(
        name => names.includes(name.toLowerCase())
    );

    return {
        ok: missing.length === 0 && tooMuch.length === 0,
        missing,
        tooMuch
    };
}

export const LIMITS = {
    browsing: {
        allowed: 300,
        window: 60000,
        per_what: 'IP'
    },

    signIn: {
        allowed: 5,
        window: 900000,
        per_what: 'IP + kasutajanimi'
    },

    purchase: {
        allowed: 10,
        window: 60000,
        per_what: 'sessioon'
    }
};

export function makeRateLimiter({
    window = 60000,
    allowed = 10,
    now = Date.now
} = {}) {
    const requests = new Map();

    function check(key) {
        const time = now();

        const rows = (requests.get(key) ?? [])
            .filter(value => value > time - window);

        requests.set(key, rows);

        if (rows.length >= allowed) {
            return {
                allowed: false,
                remaining: 0,
                retryAfter: Math.max(
                    1,
                    Math.ceil((rows[0] + window - time) / 1000)
                )
            };
        }

        rows.push(time);

        return {
            allowed: true,
            remaining: allowed - rows.length,
            retryAfter: 0
        };
    }

    return {
        check,

        clear() {
            requests.clear();
        }
    };
}

export function lockMs(failures) {
    if (failures < 5) {
        return 0;
    }

    return Math.min(
        3600000,
        60000 * (2 ** (failures - 5))
    );
}

export const NEVER_IN_GIT = [
    '.env',
    'API võtmed',
    'Privaatsed krüptovõtmed',
    'Andmebaasi paroolid',
    'Klientide isikuandmed'
];

export function requireSecrets(env, keys) {
    const result = {};

    for (const key of keys) {
        const value = env[key];

        if (typeof value !== 'string' || value.trim() === '') {
            throw new Error(`Puuduv saladus: ${key}`);
        }

        result[key] = value;
    }

    return result;
}

const PUBLIC_ENV = new Set([
    'NODE_ENV',
    'PORT',
    'HOST',
    'DB_HOST',
    'DB_PORT',
    'DB_NAME'
]);

export function makeExample(env) {
    return Object.entries(env)
        .map(([key, value]) => {
            const safe = PUBLIC_ENV.has(key)
                ? String(value).replace(/[\r\n]/g, '')
                : '';

            return `${key}=${safe}`;
        })
        .join('\n');
}