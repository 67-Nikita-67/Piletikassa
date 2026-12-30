import { withTimeout } from './health.js';

export const CHANGES = {
    silence: 'Vaikus tähendab, et keegi ei vaata',
    faults: 'Küsimus ei ole kas, vaid millal',
    users: 'Mitu kasutajat korraga',
    security: 'Avalik rakendus vajab kaitset',
    monitoring: 'Probleeme peab märkama seire'
};

export const HEALTH_TRAP =
    'Andmebaasi kontroll alive otspunktis võib viia taaskäivituste tormiks';

export const LEVELS = {
    debug: 10,
    info: 20,
    warn: 30,
    error: 40
};

export const REQUIRED_FIELDS = [
    'at',
    'level',
    'message',
    'requestId'
];

export const FORBIDDEN_FIELDS = [
    'password',
    'authorization',
    'cookie',
    'token',
    'secret',
    'card',
    'email',
    'apiKey',
    'sessionId'
];

function normalize(key) {
    return key.toLowerCase().replace(/[-_]/g, '');
}

const forbidden = new Set(
    FORBIDDEN_FIELDS.map(normalize)
);

function clean(value) {
    if (Array.isArray(value)) {
        return value.map(clean);
    }

    if (value !== null && typeof value === 'object') {
        return Object.fromEntries(
            Object.entries(value).map(([key, item]) => [
                key,
                forbidden.has(normalize(key))
                    ? '[eemaldatud]'
                    : clean(item)
            ])
        );
    }

    return value;
}

export function withLimit(dependencies, ms) {
    return Object.fromEntries(
        Object.entries(dependencies).map(([name, check]) => [
            name,
            () => withTimeout(
                Promise.resolve().then(check),
                ms
            )
        ])
    );
}

export function makeLogger({
    level = 'info',
    out = console.log,
    at = () => new Date()
} = {}) {
    return (kind, message, fields = {}) => {
        if (!(kind in LEVELS)) {
            throw new RangeError('Tundmatu logitase');
        }

        if (LEVELS[kind] < LEVELS[level]) {
            return null;
        }

        if (!fields.requestId) {
            throw new Error('requestId puudub');
        }

        const row = {
            ...clean(fields),
            at: at().toISOString(),
            level: kind,
            message
        };

        out(JSON.stringify(row));

        return row;
    };
}

export function adviseLevel(environment) {
    return environment === 'production'
        ? 'info'
        : 'debug';
}