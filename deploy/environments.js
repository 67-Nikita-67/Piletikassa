export const ENVIRONMENTS = {
    development: {
        cache: 'off',
        err: 'veateade ja virn',
        logLevel: 'debug'
    },

    test: {
        cache: 'off',
        err: 'veateade ja virn',
        logLevel: 'error'
    },

    production: {
        cache: 'on',
        err: 'ainult id, mitte virn',
        logLevel: 'info'
    }
};

export const NODE_ENV_EFFECT = [
    'Express peidab tootmises veavirna',
    'Vahemälu käitumine võib muutuda',
    'Teegid võivad kasutada tootmisrežiimi'
];

export function readEnvConfig(env) {
    const required = [
        'DB_URL',
        'SESSION_SECRET'
    ];

    const missing = required.filter(
        name => !env[name]?.trim()
    );

    if (missing.length > 0) {
        throw new Error(
            'Puuduvad seaded: ' +
            missing.join(', ')
        );
    }

    const mode = env.NODE_ENV ?? 'development';

    if (!Object.hasOwn(ENVIRONMENTS, mode)) {
        throw new RangeError('Vale NODE_ENV');
    }

    const selected = ENVIRONMENTS[mode];
    const port = Number(env.PORT ?? 3000);

    if (
        !Number.isInteger(port) ||
        port < 1 ||
        port > 65535
    ) {
        throw new RangeError('Vale PORT');
    }

    return {
        env: mode,
        port,
        dbUrl: env.DB_URL,
        sessionSecret: env.SESSION_SECRET,
        logLevel:
            env.LOG_LEVEL ?? selected.logLevel,
        cache: selected.cache,
        err: selected.err
    };
}

export function isAllowedDefault(name) {
    return [
        'PORT',
        'LOG_LEVEL',
        'NODE_ENV'
    ].includes(name);
}

export const JOBS = [
    'hardware',
    'network',
    'operatingSystem',
    'runtime',
    'securityUpdates',
    'tls',
    'deployment',
    'backups',
    'application'
];

export const HOSTING = {
    paas: {
        name: 'Platform as a Service',

        yours: [
            'backups',
            'application'
        ]
    },

    vps: {
        name: 'Virtual Private Server',

        yours: [...JOBS]
    },

    edge: {
        name: 'Edge runtime',

        yours: ['application']
    }
};

export function jobsForYou(model) {
    if (!Object.hasOwn(HOSTING, model)) {
        throw new RangeError('Tundmatu mudel');
    }

    const yours = [...HOSTING[model].yours];

    return {
        model,
        yours,
        jobCount: yours.length,
        providerCount:
            JOBS.length - yours.length
    };
}

export function adviseHosting({
    learningGoal = false,
    team = 1,
    needsFilesystem = false
} = {}) {
    if (learningGoal) {
        return 'vps';
    }

    if (needsFilesystem || team > 1) {
        return 'paas';
    }

    return 'edge';
}