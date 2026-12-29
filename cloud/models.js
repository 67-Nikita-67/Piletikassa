import { REGION_KM } from '../materials/regions.js';

export const LAYERS = [
    'network',
    'hardware',
    'virtualization',
    'operating system',
    'runtime',
    'application',
    'data',
    'access'
];

export const MODELS = {
    iaas: 5,
    paas: 3,
    faas: 3,
    saas: 2
};

export const ALWAYS_YOURS = [
    'data',
    'access'
];

export function whoManages(model, layer) {
    if (!Object.hasOwn(MODELS, model)) {
        throw new RangeError('Tundmatu mudel');
    }

    const index = LAYERS.indexOf(layer);

    if (index === -1) {
        throw new RangeError('Tundmatu kiht');
    }

    const boundary = LAYERS.length - MODELS[model];

    return index >= boundary
        ? 'you'
        : 'provider';
}

export function yourLayers(model) {
    return LAYERS.filter(
        layer => whoManages(model, layer) === 'you'
    ).length;
}

export const PAAS_VS_FAAS = {
    responsibility: 'Samad vastutuskihid',

    lifetime: 'PaaS töötab pidevalt, FaaS käivitub vajadusel',

    invoice: 'FaaS arvestab kutsete arvu ja täitmise kestust'
};

export function suitableModel({
    persistentConnection = false,
    rareUse = false,
    own_os = false,
    readyMadeSolution = false
} = {}) {
    if (own_os) {
        return 'iaas';
    }

    if (readyMadeSolution) {
        return 'saas';
    }

    if (persistentConnection) {
        return 'paas';
    }

    if (rareUse) {
        return 'faas';
    }

    return 'paas';
}

export const SPEED_OF_LIGHT_KM_S = 200000;

export function minRttMs(km) {
    if (!Number.isFinite(km) || km < 0) {
        throw new RangeError('Vale vahemaa');
    }

    const ms = (km * 2 / SPEED_OF_LIGHT_KM_S) * 1000;

    return Math.round(ms * 10) / 10;
}

const EU_REGIONS = [
    'sweden-central',
    'west-europe',
    'north-europe'
];

export const REGIONS = Object.fromEntries(
    Object.entries(REGION_KM).map(([code, value]) => [
        code,
        {
            ...value,
            eu: EU_REGIONS.includes(code)
        }
    ])
);

export function regionRtt() {
    return Object.entries(REGIONS)
        .map(([code, value]) => ({
            code,
            ...value,
            rttMs: minRttMs(value.km)
        }))
        .sort((a, b) => a.km - b.km);
}

export const TIERS = {
    zone: {
        protects: 'Andmekeskuse rikke eest'
    },

    region: {
        protects: 'Terve piirkonna katastroofi eest mitme piirkonna kasutamisel'
    }
};

export const ZONE_LIMIT =
    'Tsoonid kaitsevad andmekeskuse rikke eest, mitte piirkonna eest';

export function isInEurope(code) {
    if (!Object.hasOwn(REGIONS, code)) {
        throw new RangeError('Tundmatu piirkond');
    }

    return REGIONS[code].eu;
}

export function pickRegion({
    personalData = false
} = {}) {
    const choices = regionRtt().filter(
        region => !personalData || region.eu
    );

    return {
        ...choices[0],
        inChoice: choices.length
    };
}

export const BACKUP_RULE =
    'Varukoopia asukoht on sama juriidiline küsimus nagu põhiandmete asukoht';