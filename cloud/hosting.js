export { readSettings } from '../materials/settings.js';

export const SETTINGS_PLACE = {
    local: '.env',
    cloud: 'App Service Application Settings',
    secret: 'KeyVault reference',
    access: 'process.env'
};

export const SLOTS = {
    production: 'Kasutajatele mõeldud keskkond',

    staging: 'Testimise keskkond',

    cost: 'Tasuta astmel pesasid EI OLE'
};

export const STICKY = [
    'DB_HOST',
    'DB_NAME',
    'ENVIRONMENT'
];

export function swapPreview({
    production,
    staging
}, sticky = []) {
    const keys = new Set([
        ...Object.keys(production),
        ...Object.keys(staging)
    ]);

    return [...keys]
        .filter(key => !sticky.includes(key))
        .filter(key => production[key] !== staging[key])
        .map(key => ({
            setting: key,
            from: production[key],
            to: staging[key]
        }));
}

export function ipToNumber(ip) {
    const parts = ip.split('.');

    if (
        parts.length !== 4 ||
        parts.some(part =>
            !/^\d{1,3}$/.test(part) ||
            Number(part) > 255
        )
    ) {
        throw new RangeError('Vigane IPv4 aadress');
    }

    return parts.reduce(
        (result, part) => result * 256 + Number(part),
        0
    );
}

export function ipAllowed(ip, rules) {
    const value = ipToNumber(ip);

    for (const rule of rules) {
        const from = ipToNumber(rule.from);
        const end = ipToNumber(rule.end);

        if (from > end) {
            throw new RangeError('Vigane IP vahemik');
        }

        if (value >= from && value <= end) {
            return {
                allowed: true,
                rule: rule.name
            };
        }
    }

    return {
        allowed: false,
        rule: null
    };
}

export const AZURE_RULE_TRAP =
    'Azure teenuste lubamine võib lubada kõik Azure kliendid, mitte ainult sinu rakenduse';

export const REAL_FIX =
    'Privaatne otspunkt: andmebaas ei ole avalikus võrgus';

export const BACKUP = {
    whereTo: 'Taastamine loob UUE serveri',

    original: 'Originaal jääb puutumata',

    pointInTime: 'Taastamine valitud ajahetke'
};