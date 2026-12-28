import { escapeHtml } from '../materials/escape.js';

export const KINDS = {
    reflected: {
        where: 'HTTP vastuses',
        lifetime: 'üks päring',
        toWhom: 'üks kasutaja'
    },
    stored: {
        where: 'andmebaasis',
        lifetime: 'kuni andmete kustutamiseni',
        toWhom: 'KÕIK kasutajad, ka administraator'
    },
    dom_based: {
        where: 'brauseris, server ei näe',
        lifetime: 'lehe kasutamise ajal',
        toWhom: 'lehe kasutaja'
    }
};

export const RIGHT_API = {
    text: ['textContent', 'createTextNode'],
    attribute: ['setAttribute'],
    structure: ['createElement']
};

export const WRONG_API = {
    text: ['innerHTML', 'outerHTML', 'document.write'],
    worse: ['eval', 'new Function']
};

export const ALLOWED_SCHEMES = ['http:', 'https:'];

export function isSafeUrl(value) {
    try {
        const url = new URL(
            String(value).trim(),
            'https://piletikassa.example'
        );

        return ALLOWED_SCHEMES.includes(url.protocol);
    } catch {
        return false;
    }
}

export function escapeFor(context, value) {
    switch (context) {
        case 'text':
        case 'attribute':
            return escapeHtml(value);

        case 'url':
            return isSafeUrl(value) ? escapeHtml(value) : '#';

        case 'script':
            return JSON.stringify(String(value))
                .replaceAll('<', '\\u003c')
                .replaceAll('>', '\\u003e')
                .replaceAll('&', '\\u0026')
                .replaceAll('\u2028', '\\u2028')
                .replaceAll('\u2029', '\\u2029');

        default:
            throw new Error(`Tundmatu kontekst: ${context}`);
    }
}

export const RULE = {
    inStore: 'toores väärtus',
    inInput: 'Valideeri sisend, ära põgenda',
    inOutput: 'Põgenda väljundi konteksti järgi'
};

export const PAGE = {
    script: ['/app.js'],
    style: ['/style.css'],
    img: ['/logo.png'],
    connect: ['/api/events'],
    font: []
};

function sourcesFor(values, origin) {
    const sources = new Set();

    for (const value of values ?? []) {
        const url = new URL(value, origin);

        if (url.protocol === 'data:') {
            sources.add('data:');
        } else if (url.origin === origin) {
            sources.add("'self'");
        } else if (url.protocol === 'https:') {
            sources.add(url.origin);
        }
    }

    return [...sources];
}

export function cspFor(
    page,
    { origin = 'https://piletikassa.example', nonce = '' } = {}
) {
    const rules = ["default-src 'none'"];

    for (const name of [
        'script', 'style', 'img', 'connect', 'font'
    ]) {
        const sources = sourcesFor(page[name], origin);

        if (name === 'script') {
            const index = sources.indexOf('data:');

            if (index !== -1) {
                sources.splice(index, 1);
            }

            if (nonce) {
                if (!/^[A-Za-z0-9+/_=-]+$/.test(nonce)) {
                    throw new Error('Vigane nonce');
                }

                sources.push(`'nonce-${nonce}'`);
            }
        }

        rules.push(
            `${name}-src ${sources.join(' ') || "'none'"}`
        );
    }

    const parents = sourcesFor(page.framedBy, origin);

    rules.push("object-src 'none'");
    rules.push("base-uri 'none'");
    rules.push("form-action 'self'");

    rules.push(
        `frame-ancestors ${parents.join(' ') || "'none'"}`
    );

    return rules.join('; ');
}

export function gradeCsp(csp) {
    const warnings = [];
    const text = String(csp);

    if (text.includes("'unsafe-inline'")) {
        warnings.push('unsafe-inline TÜHISTAB CSP kaitset');
    }

    if (text.includes("'unsafe-eval'")) {
        warnings.push('unsafe-eval lubab ohtliku koodi');
    }

    if (!text.includes('default-src')) {
        warnings.push('default-src puudub');
    }

    if (/(^|\s)\*(?=\s|;|$)/.test(text)) {
        warnings.push('Liiga lai metamärk');
    }

    if (!text.includes("object-src 'none'")) {
        warnings.push('object-src ei ole suletud');
    }

    return {
        ok: warnings.length === 0,
        warnings
    };
}