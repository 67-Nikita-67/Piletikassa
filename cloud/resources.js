export const STUDENT_ACCOUNT = {
    card: 'Pangakaarti EI OLE vaja',

    atEnd: 'Krediidi lõppedes teenused PEATUVAD, kui kululimiit kehtib',

    free_tiers: [
        'App Service',
        'Azure Functions',
        'Storage',
        'Azure SQL'
    ]
};

export const GROUP = {
    region: 'Rühma piirkond on METAANDMETE asukoht',

    rule: 'üks katsetus, üks ressursirühm'
};

export function makeGroup(resources) {
    const alive = new Set(
        resources.map(resource => resource.name)
    );

    return {
        deleteOneByOne(names) {
            for (const name of names) {
                alive.delete(name);
            }

            return [...alive];
        },

        deleteGroup() {
            alive.clear();

            return [...alive];
        },

        aliveCount() {
            return alive.size;
        }
    };
}

export const NAME_RULES = {
    storageAccount: {
        min: 3,
        max: 24,
        pattern: /^[a-z0-9]+$/,
        global: true,
        why: 'Nimi on osa domeenist'
    },

    resourceGroup: {
        min: 1,
        max: 90,
        pattern: /^[a-zA-Z0-9_.()-]+$/,
        global: false,
        endForbidden: /\.$/
    },

    webApp: {
        min: 2,
        max: 60,
        pattern: /^[a-zA-Z0-9-]+$/,
        global: true,
        edgeHyphen: true
    },

    keyVault: {
        min: 3,
        max: 24,
        pattern: /^[a-zA-Z][a-zA-Z0-9-]*$/,
        global: true,
        edgeHyphen: true,
        noDoubleHyphen: true
    }
};

export function checkName(type, name) {
    const rule = NAME_RULES[type];

    if (!rule) {
        throw new RangeError('Tundmatu ressursi tüüp');
    }

    const errors = [];

    if (
        name.length < rule.min ||
        name.length > rule.max
    ) {
        errors.push(
            `pikkus ${name.length}, lubatud ${rule.min}-${rule.max}`
        );
    }

    if (!rule.pattern.test(name)) {
        errors.push('lubamatu märk');
    }

    if (
        rule.edgeHyphen &&
        (name.startsWith('-') || name.endsWith('-'))
    ) {
        errors.push('sidekriips nime servas');
    }

    if (
        rule.noDoubleHyphen &&
        name.includes('--')
    ) {
        errors.push('järjestikused sidekriipsud');
    }

    if (
        rule.endForbidden &&
        rule.endForbidden.test(name)
    ) {
        errors.push('lubamatu lõpp');
    }

    return {
        ok: errors.length === 0,
        errors
    };
}

export function makeRegistry(taken = []) {
    const used = new Set(
        taken.map(name => name.toLowerCase())
    );

    return {
        attempt(name) {
            const key = name.toLowerCase();

            if (used.has(key)) {
                return {
                    free: false,
                    name
                };
            }

            used.add(key);

            return {
                free: true,
                name
            };
        }
    };
}

export const ACRONYMS = {
    'north-europe': 'neu',
    'west-europe': 'weu',
    'sweden-central': 'swc',
    'east-us': 'eus',
    'southeast-asia': 'sea'
};

const PREFIXES = {
    storageAccount: 'st',
    resourceGroup: 'rg',
    webApp: 'app',
    keyVault: 'kv'
};

export function makeName({
    type,
    project,
    env,
    region
}) {
    const prefix = PREFIXES[type];
    const short = ACRONYMS[region];

    if (!prefix || !short) {
        throw new RangeError('Tundmatu tüüp või piirkond');
    }

    const separator =
        type === 'storageAccount' ? '' : '-';

    const name = [
        prefix,
        project,
        env,
        short
    ].join(separator).toLowerCase();

    return {
        name,
        ...checkName(type, name)
    };
}

function safe(value) {
    if (!/^[a-zA-Z0-9_.-]+$/.test(String(value))) {
        throw new RangeError('Sobimatu käsu argument');
    }

    return String(value);
}

export function azCmd(action, p = {}) {
    switch (action) {
        case 'group':
            return `az group create --name ${safe(p.group)} --location ${safe(p.region)}`;

        case 'storage':
            return `az storage account create --name ${safe(p.name)} --resource-group ${safe(p.group)} --location ${safe(p.region)} --sku Standard_LRS`;

        case 'webapp':
            return `az webapp create --name ${safe(p.name)} --resource-group ${safe(p.group)} --plan ${safe(p.plan)}`;

        case 'settings':
            return `az webapp config appsettings set --name ${safe(p.name)} --resource-group ${safe(p.group)} --settings @secret-settings.json`;

        case 'remove':
            return `az group delete --name ${safe(p.group)} --yes --no-wait`;

        default:
            throw new RangeError('Tundmatu tegevus');
    }
}

export const CLEANUP_RULE =
    'Katsetus lõpeb käsuga az group delete';