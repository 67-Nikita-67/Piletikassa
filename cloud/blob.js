export const ACCESS_LEVELS = {
    privateBox: {
        byDefault: true,
        anonymousRead: false,
        anonymousListing: false
    },

    blob: {
        byDefault: false,
        anonymousRead: true,
        anonymousListing: false
    },

    container: {
        byDefault: false,
        anonymousRead: true,
        anonymousListing: true
    }
};

export const LISTING_TRAP =
    'Konteineri tasemel nimi ei kaitse, sest loetelu on avalik';

export function pickTier({
    publicBox = false,
    publicListing = false
} = {}) {
    if (publicListing) {
        return 'container';
    }

    if (publicBox) {
        return 'blob';
    }

    return 'privateBox';
}

export const THREE_WAYS = {
    accountKey: {
        description: 'Kogu konto võti',
        toWhom: 'Kliendile mitte kunagi'
    },

    sas: {
        description: 'Piiratud õiguste ja kestusega märk',
        toWhom: 'Konkreetse tegevuse jaoks kliendile'
    },

    identity: {
        description: 'Hallatud identiteet',
        toWhom: 'Azure teenusele'
    }
};

export function makeSasPolicy({
    activity,
    fileSizeMb = 0
}) {
    if (activity === 'download') {
        return {
            permissions: 'r',
            lengthMin: 5
        };
    }

    if (activity === 'upload') {
        return {
            permissions: 'cw',

            lengthMin: fileSizeMb >= 20
                ? 20
                : 5
        };
    }

    throw new RangeError('Tundmatu tegevus');
}

export const STORAGE_TIERS = {
    hot: {
        minimumDays: 0,
        latency: 'Kohe'
    },

    cool: {
        minimumDays: 30,
        latency: 'Kohe'
    },

    cold: {
        minimumDays: 90,
        latency: 'Kohe'
    },

    archive: {
        minimumDays: 180,
        latency: 'Taastamine võib võtta TUNDE'
    }
};

export function actualRetention(tier, days) {
    const item = STORAGE_TIERS[tier];

    if (!item || days < 0) {
        throw new RangeError('Vale salvestustase või kestus');
    }

    return {
        actual: days,
        billed: Math.max(days, item.minimumDays),
        penalty: days < item.minimumDays
    };
}

export function pickStorageTier({
    requestsPerMonth = 0,
    ageInDays = 0
} = {}) {
    if (requestsPerMonth >= 10 || ageInDays < 30) {
        return 'hot';
    }

    if (requestsPerMonth === 0 && ageInDays >= 180) {
        return 'archive';
    }

    if (requestsPerMonth <= 1 && ageInDays >= 90) {
        return 'cold';
    }

    return 'cool';
}

export const CONNECTION_LEVELS = [
    {
        level: 1,
        how: 'võti koodis',
        secrets: 1
    },
    {
        level: 2,
        how: 'keskkonnamuutuja',
        secrets: 1
    },
    {
        level: 3,
        how: 'Key Vault',
        secrets: 1
    },
    {
        level: 4,
        how: 'hallatud identiteet',
        secrets: 0
    }
];

export function bestConnection({
    azureInside = false,
    keyVault = false
} = {}) {
    if (azureInside) {
        return CONNECTION_LEVELS[3];
    }

    if (keyVault) {
        return CONNECTION_LEVELS[2];
    }

    return CONNECTION_LEVELS[1];
}

export function maskSecret(connectionString) {
    return connectionString.replace(
        /(AccountKey|SharedAccessSignature|Password|ClientSecret)=[^;]*/gi,
        '$1=***'
    );
}

export const SAS_REVOCATION =
    'Kontovõtmega loodud eraldiseisva SAS-i tühistamiseks võib olla vaja vahetada konto võti; muud SAS-i liigid toetavad teisi tühistamisviise';