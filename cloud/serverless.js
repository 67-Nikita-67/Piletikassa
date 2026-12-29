export const BINDING_KINDS = {
    trigger: 'Funktsioonil on täpselt üks päästik',
    input: 'Sisendandmed saadakse sidumise kaudu',
    output: 'Platvorm kirjutab väärtuse, mille tagastad'
};

export const TWO_SHAPES = {
    byHand: [
        'Loo ühendus',
        'Loe sisendandmed',
        'Töötle andmed',
        'Salvesta tellimus',
        'Saada sõnum'
    ],

    binding: [
        'Töötle sisendandmed',
        'Tagasta väljundid'
    ]
};

export const BINDING_LIMIT =
    'Sidumine aitab kirjutada, kuid idempotentsus on ikka sinu vastutus';

export function makeFunction({
    trigger,
    inputs = [],
    outputs = []
} = {}) {
    if (!trigger) {
        throw new RangeError('Päästik puudub');
    }

    return {
        bindingCount:
            1 + inputs.length + outputs.length,

        async start(input, handler) {
            const result = await handler(input);

            return Object.fromEntries(
                outputs.map(name => [
                    name,
                    result?.[name] ?? null
                ])
            );
        }
    };
}

export const FREE_QUOTA = {
    calls: 1000000,
    gbs: 400000
};

export const COST = {
    perMillionCalls: 0.20,
    perGbSecond: 0.000016
};

export function gbSeconds({
    calls,
    lengthMs,
    memMb
}) {
    const roundedTime =
        Math.ceil(lengthMs / 100) * 100;

    const roundedMemory =
        Math.ceil(memMb / 128) * 128;

    return calls *
        (roundedTime / 1000) *
        (roundedMemory / 1024);
}

export function costPerMonth({
    calls,
    lengthMs,
    memMb
}) {
    const gbs = gbSeconds({
        calls,
        lengthMs,
        memMb
    });

    const callsOver = Math.max(
        0,
        calls - FREE_QUOTA.calls
    );

    const gbsOver = Math.max(
        0,
        gbs - FREE_QUOTA.gbs
    );

    const callCost =
        callsOver / 1000000 *
        COST.perMillionCalls;

    const executionCost =
        gbsOver * COST.perGbSecond;

    const usd = Number(
        (callCost + executionCost).toFixed(2)
    );

    return {
        calls,
        gbs,
        callsOver,
        gbsOver,
        freeInside:
            callsOver === 0 && gbsOver === 0,
        usd
    };
}

export const COLD_START_CURE = {
    always_ready:
        'Hoia eksemplar valmis — maksab kogu aeg',

    premium:
        'Kasuta Premium plaani — lisakulu',

    dedicated:
        'Kasuta püsivat serverit — püsikulu',

    smaller_bundle:
        'Väiksem pakett ja vähem sõltuvusi'
};

export const EDGE = {
    runtime: 'V8 isolate',

    start: 'Käivitusaeg millisekundid',

    missing: [
        'fs ja failisüsteem',
        'toored TCP net-pesad',
        'piiramatu protsessoriaeg'
    ]
};

export const EDGE_STORE = {
    r2: 'Objektihoidla ilma tavapärase väljundliikluse tasuta',

    d1: 'SQLite andmebaas servas',

    kv: 'Võtme ja väärtuse hoidla'
};

export function suitableRuntime({
    needsFile = false,
    cpuMs = 0,
    usersWorldwide = false,
    requestsPerSecond = 0
} = {}) {
    if (needsFile) {
        return 'Node — App Service or Functions';
    }

    if (cpuMs > 100) {
        return 'App Service';
    }

    if (usersWorldwide) {
        return 'edge — V8 isolate near the user';
    }

    if (requestsPerSecond < 1) {
        return 'Functions on consumption plan';
    }

    return 'App Service';
}

export const EDGE_LIMIT =
    'Serv toob koodi kasutaja juurde, kuid andmed jäävad sinna, kus nad on';