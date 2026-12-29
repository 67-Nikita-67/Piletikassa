export function sampling({
    eventCount,
    percent
}) {
    if (percent <= 0 || percent > 100) {
        throw new RangeError(
            'Vale proovivõtu protsent'
        );
    }

    const still = Math.round(
        eventCount * percent / 100
    );

    const itemCount = 100 / percent;

    return {
        eventCount,
        percent,
        still,
        itemCount,
        naiveList: still,
        scaledList: still * itemCount
    };
}

export function countingError({
    eventCount,
    percent
}) {
    if (eventCount === 0) {
        return 0;
    }

    const result = sampling({
        eventCount,
        percent
    });

    return Number(
        (
            Math.abs(
                eventCount - result.naiveList
            ) / eventCount * 100
        ).toFixed(2)
    );
}

export const SAMPLING_RULE =
    'Tavalisi päringuid võib proovivõtta, aga vead ja hoiatused hoia täies mahus';

export function reviewScaleRule(rule, env) {
    const problems = [];

    if (
        rule.outCooldownMin < env.startMin
    ) {
        problems.push(
            'Jahtumine on lühem kui eksemplari käivitus'
        );
    }

    if (
        rule.inCooldownMin <=
        rule.outCooldownMin
    ) {
        problems.push(
            'sisse-skaleerimine peab olema aeglasem'
        );
    }

    if (rule.min < 2) {
        problems.push(
            'Üks eksemplar tähendab võimalikku seisakut'
        );
    }

    if (!Number.isFinite(rule.max)) {
        problems.push(
            'Maksimum puudub — arve võib kasvada'
        );
    } else {
        if (rule.max < rule.min) {
            problems.push(
                'Maksimum on väiksem kui miinimum'
            );
        }

        const connections =
            rule.max * env.poolSize;

        if (
            connections > env.dbConnections
        ) {
            problems.push(
                `Andmebaasi ühendused: ${connections} > ${env.dbConnections}`
            );
        }
    }

    return {
        ok: problems.length === 0,
        problems
    };
}

export function maxMonthCost({
    max,
    eurPerInstanceDay,
    days = 30
}) {
    return Number(
        (
            max *
            eurPerInstanceDay *
            days
        ).toFixed(2)
    );
}

export const TWO_DIRECTIONS = {
    vertical: {
        meaning: 'Võimsam server',

        helps:
            'Kui üks päring vajab rohkem ressursse',

        limit:
            'Serveril on maksimaalne suurus'
    },

    horizontal: {
        meaning: 'Rohkem serveri eksemplare',

        helps:
            'Rohkem samaaegseid päringuid',

        limit:
            'Rakendus peab olema OLEKUTA'
    }
};

export function doesScale({
    sessionsInMemory = false,
    filesOnDisk = false
} = {}) {
    const obstacles = [];

    if (sessionsInMemory) {
        obstacles.push(
            'Seanss on ühe eksemplari mälus'
        );
    }

    if (filesOnDisk) {
        obstacles.push(
            'Failid on ühe eksemplari kettal'
        );
    }

    return {
        scales: obstacles.length === 0,
        obstacles
    };
}

export const STICKY_COST = [
    'Kasutajad ei jagune võrdselt eksemplaride vahel',

    'Taaskäivitus logib välja KÕIK eksemplari kasutajad',

    'automaatskaleerimine ei lahenda seansi probleemi',

    'Eksemplari eemaldamine katkestab seansid'
];

export const ONE_IS_NEVER_ENOUGH = [
    'Serveri rike',
    'Rakenduse uuendamine',
    'Planeeritud hooldus'
];

export function instancesNeeded({
    requestsPerSecond,
    perInstance
}) {
    if (perInstance <= 0) {
        throw new RangeError(
            'Eksemplari võimsus peab olema positiivne'
        );
    }

    return Math.max(
        2,
        Math.ceil(
            requestsPerSecond / perInstance
        ) + 1
    );
}

export const BUDGET = {
    does:
        'Saadab eelarve hoiatuse',

    does_not:
        'Hoiatus ei peata teenust',

    real_limit:
        'Teenuse peatamine vajab eraldi lahendust',

    forStudent:
        'Teenused peatuvad krediidi lõppedes, kui kululimiit kehtib'
};

export const PRICES = {
    storagePerGb: 0.018,
    outputPerGb: 0.081,
    freeOutputGb: 100
};

export function spendPerMonth({
    appServiceEurPerDay,
    dbEurPerDay,
    storageGb,
    outputGb,
    days = 30
}) {
    const services = Number(
        (
            (
                appServiceEurPerDay +
                dbEurPerDay
            ) * days
        ).toFixed(2)
    );

    const retention = Number(
        (
            storageGb *
            PRICES.storagePerGb
        ).toFixed(2)
    );

    const paidOutput = Math.max(
        0,
        outputGb - PRICES.freeOutputGb
    );

    const output = Number(
        (
            paidOutput *
            PRICES.outputPerGb
        ).toFixed(2)
    );

    const total = Number(
        (
            services +
            retention +
            output
        ).toFixed(2)
    );

    return {
        services,
        retention,
        output,
        total
    };
}

export const TERMINATION_RULE =
    'Katsetus lõpeb ressursirühma kustutamisega';