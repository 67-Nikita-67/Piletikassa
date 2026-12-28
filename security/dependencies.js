export const RED_FLAGS = [
    {
        name: 'new',
        why: 'Väga uus pakett vajab põhjalikumat kontrolli'
    },
    {
        name: 'typosquatting',
        why: 'Nime skvottimine võib kasutajat eksitada'
    },
    {
        name: 'postinstall',
        why: 'Paigaldusskript töötab sinu õigustega'
    },
    {
        name: 'noRepository',
        why: 'Lähtekoodi on raske kontrollida'
    },
    {
        name: 'fewDownloads',
        why: 'Vähe kasutajaid ja kogukonna tagasisidet'
    },
    {
        name: 'abandoned',
        why: 'Paketti ei pruugita enam hooldada'
    }
];

export function gradePackage(info) {
    const findings = [];

    if (info.ageInDays !== undefined &&
        info.ageInDays < 30) {
        findings.push('new');
    }

    if (info.typosquatting === true) {
        findings.push('typosquatting');
    }

    if (info.postinstall === true) {
        findings.push('postinstall');
    }

    if (info.store === null || info.store === '') {
        findings.push('noRepository');
    }

    if (info.downloadsPerWeek !== undefined &&
        info.downloadsPerWeek < 1000) {
        findings.push('fewDownloads');
    }

    if (info.lastReleaseMonthsAgo !== undefined &&
        info.lastReleaseMonthsAgo > 24) {
        findings.push('abandoned');
    }

    return {
        ok: findings.length === 0,
        findings
    };
}

export function readAudit(report) {
    const metadata = report?.metadata;
    const vulnerabilities = metadata?.vulnerabilities;

    if (!vulnerabilities || !metadata?.dependencies) {
        throw new Error('npm audit andmed puuduvad');
    }

    const packages = Number(metadata.dependencies.total ?? 0);

    const weaknesses = Number(vulnerabilities.total ?? 0);

    const hard =
        Number(vulnerabilities.high ?? 0) +
        Number(vulnerabilities.critical ?? 0);

    const ratioPercent = packages > 0
        ? Number(((weaknesses / packages) * 100).toFixed(1))
        : 0;

    return {
        packages,
        weaknesses,
        hard,
        ratioPercent,
        breaksBuild: hard > 0
    };
}

export const NEVER_LOGGED = [
    'password',
    'passwordHash',
    'authorization',
    'cookie',
    'token',
    'refreshToken',
    'secret',
    'apiKey',
    'email',
    'personalCode',
    'cardNumber',
    'cvv',
    'sessionId',
    'privateKey'
];

function normalName(key) {
    return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

const privateNames = new Set(
    NEVER_LOGGED.map(normalName)
);

function scrub(value, visited) {
    if (value === null || typeof value !== 'object') {
        return value;
    }

    if (visited.has(value)) {
        return '[circular]';
    }

    visited.add(value);

    if (Array.isArray(value)) {
        return value.map(item => scrub(item, visited));
    }

    return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [
            key,

            privateNames.has(normalName(key))
                ? '[eemaldatud]'
                : scrub(item, visited)
        ])
    );
}

export function scrubForLog(value) {
    if (value === null || value === undefined) {
        return {};
    }

    return scrub(value, new WeakSet());
}

export const AI_REVIEW = [
    {
        what: 'Väljamõeldud paketinimi',
        check: 'Kontrolli paketi olemasolu ja dokumentatsiooni'
    },
    {
        what: 'HTML väljund',
        check: 'Kontrolli textContent ja innerHTML kasutamist'
    },
    {
        what: 'Shell käsud',
        check: 'Kontrolli argumentide edastamist'
    },
    {
        what: 'SQL päringud',
        check: 'Kontrolli päringute parametriseerimist'
    },
    {
        what: 'Veakäsitlus',
        check: 'Kontrolli, et erindid ei kaoks vaikides'
    },
    {
        what: 'Autentimine ja saladused',
        check: 'Kontrolli ligipääsu ja võtmete hoidmist'
    }
];

export const NOT_IN_PROMPT = [
    'Paroolid',
    'API võtmed',
    'Privaatsed võtmed',
    'Klientide isikuandmed',
    'Sessiooni- ja ligipääsumärgid'
];

export function reviewPoints(code) {
    const patterns = [
        {
            name: 'innerHTML',
            regex: /\binnerHTML\s*=/g
        },
        {
            name: 'shell',
            regex: /\bexec\s*\(/g
        },
        {
            name: 'eval',
            regex: /\beval\s*\(/g
        },
        {
            name: 'emptyCatch',
            regex: /catch\s*(?:\([^)]*\))?\s*\{\s*\}/g
        },
        {
            name: 'dynamicSQL',
            regex: /\b(?:query|execute)\s*\(\s*`[^`]*\$\{/g
        }
    ];

    const candidates = [];

    for (const pattern of patterns) {
        for (const match of String(code).matchAll(pattern.regex)) {
            candidates.push({
                kind: pattern.name,
                position: match.index
            });
        }
    }

    return {
        candidateCount: candidates.length,
        candidates,
        inToken: 'KANDIDAADID, mitte kinnitatud turvavead'
    };
}