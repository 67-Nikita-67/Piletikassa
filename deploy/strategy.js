export const WAYS = {
    byHand: {
        repeatable: false,
        back: 'Kopeeri vana versioon tagasi'
    },

    git: {
        repeatable: true,
        back: 'Checkout eelmine kommit'
    },

    container: {
        repeatable: true,
        back: 'Eelmine kujutise SILT'
    }
};

export const INTERIM_TRAP =
    'Poolik üleslaadimine on segu vanast ja uuest versioonist';

export function release({
    userCount,
    strategy,
    detectedAt = 1,
    totalTime = 10,
    canaryPercent = 5
}) {
    let fraction;

    switch (strategy) {
        case 'big bang':
            fraction = 1;
            break;

        case 'blue-green':
            fraction = detectedAt / totalTime;
            break;

        case 'canary':
            fraction = canaryPercent / 100;
            break;

        default:
            throw new RangeError(
                'Tundmatu strateegia'
            );
    }

    fraction = Math.max(
        0,
        Math.min(1, fraction)
    );

    const touched = Math.round(
        userCount * fraction
    );

    return {
        touched,
        share: fraction * 100
    };
}

export const BLUE_GREEN_COST =
    'Kaks keskkonda võivad tähendada kahekordset arvet';

export const GIT_STEPS = [
    'Loo paljas hoidla',
    'Lisa remote',
    'Pushi kommit',
    'Checkout --work-tree',
    'Käivita rakendus'
];

export const GIT_LIMIT =
    'Ehitus toimub SERVERIS';

export const BRANCH_STEPS = [
    'Loo haru',
    'Muuda koodi',
    'Käivita CI',
    'Ühenda main-i',
    'Juuruta'
];

export const TAG_PROMISE =
    'Väljalaske silt peab olema MUUTUMATU';

export function isDeployable({
    committed,
    remoteBranchExists,
    lockFile,
    testsGreen
}) {
    const obstacles = [];

    if (!committed) {
        obstacles.push('Kommitimata muudatused');
    }

    if (!remoteBranchExists) {
        obstacles.push('Kaugharu puudub');
    }

    if (!lockFile) {
        obstacles.push('package-lock.json puudub');
    }

    if (!testsGreen) {
        obstacles.push('Testid on punased');
    }

    return {
        deployable: obstacles.length === 0,
        obstacles
    };
}

export const DOWNTIME_EFFECT = {
    free: 'Tasuta aste võib pärast vaikust magada',

    what_not:
        'Pidev pingimine võib olla kvoodi raiskamine'
};