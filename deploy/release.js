export const PROXY_RULES = {
    redirect: 'HTTP peab suunama HTTPS-i',
    host: 'Host päis peab jõudma rakenduseni',
    forwardedFor: 'Rakendus peab nägema kliendi IP-d',
    forwardedProto: 'Secure küpsis vajab õiget protokolli'
};

export function auditProxy(config) {
    const text = config.replace(
        /^\s*#.*$/gm,
        ''
    );

    const httpBlock = text
        .split(/(?=server\s*\{)/)
        .find(block =>
            /listen\s+80\s*;/.test(block)
        ) ?? '';

    const rules = {
        redirect:
            /return\s+301\s+https:\/\//.test(httpBlock),

        host:
            /proxy_set_header\s+Host\s+\$host\s*;/.test(text),

        forwardedFor:
            /proxy_set_header\s+X-Forwarded-For\s+\$(proxy_add_x_forwarded_for|remote_addr)\s*;/.test(text),

        forwardedProto:
            /proxy_set_header\s+X-Forwarded-Proto\s+\$scheme\s*;/.test(text)
    };

    const missing = Object.keys(rules).filter(
        key => !rules[key]
    );

    return {
        ok: missing.length === 0,
        missing,
        breaks: missing.map(
            key => PROXY_RULES[key]
        )
    };
}

export const PROXY_TRAP =
    'Ilma trust proxy seadeta võib sageduspiirang lugeda kõiki kasutajaid üheks';

export function visibleIp({
    trustProxy,
    proxyIp,
    forwardedFor
}) {
    if (!trustProxy || !forwardedFor) {
        return proxyIp;
    }

    return forwardedFor
        .split(',')
        .map(ip => ip.trim())
        .filter(Boolean)
        .at(-1) ?? proxyIp;
}

export const CERTIFICATE = {
    validity: 90,
    renewBefore: 30,
    trial: 'certbot renew --dry-run'
};

export function certificateState(daysLeft) {
    if (daysLeft <= 0) {
        return {
            state: 'EXPIRED',
            action: 'Sait ei avane tavapäraselt brauseris'
        };
    }

    if (daysLeft <= CERTIFICATE.renewBefore) {
        return {
            state: 'renew',
            action: 'Uuenda sertifikaat'
        };
    }

    return {
        state: 'ok',
        action: 'Sertifikaat kehtib'
    };
}

export const CHECKLIST = [
    {
        id: 'tests',
        ask: 'Kas testid on rohelised?',
        source: 'C12 ja C15'
    },
    {
        id: 'security',
        ask: 'Kas turvakontroll tehtud?',
        source: 'C11 ja C12'
    },
    {
        id: 'secrets',
        ask: 'Kas saladused on kaitstud?',
        source: 'C14 ja C15'
    },
    {
        id: 'migration',
        ask: 'Kas migratsioon on kontrollitud?',
        source: 'C09 ja C15'
    },
    {
        id: 'backup',
        ask: 'Kas varukoopia on TAASTATUD?',
        source: 'C14'
    },
    {
        id: 'https',
        ask: 'Kas HTTPS töötab?',
        source: 'C15'
    },
    {
        id: 'monitoring',
        ask: 'Kas seire ja hoiatused töötavad?',
        source: 'C14'
    }
];

export function check(state) {
    const missing = CHECKLIST
        .filter(item => state[item.id] !== true)
        .map(item => item.id);

    return {
        release: missing.length === 0,
        missing
    };
}

export const THREE_SERVERS = {
    webServer: [
        'TLS',
        'security headers',
        'HTTP -> HTTPS redirect',
        'reverse proxy'
    ],

    appServer: [
        'routes and business rules',
        'authentication',
        'request validation'
    ],

    dbServer: [
        'foreign keys and uniqueness',
        'transactions',
        'data integrity'
    ]
};

export function whoOwns(task) {
    for (const [server, tasks] of
        Object.entries(THREE_SERVERS)
    ) {
        if (tasks.includes(task)) {
            return server;
        }
    }

    throw new RangeError('Tundmatu ülesanne');
}

export const LAST_QUESTION =
    'Kes saab teada, kui rakendus täna öösel kukub?';