import { createCheck } from './c12-check.js';
import * as S from '../cloud/monitoring.js';

const { on, finish } = createCheck();

// 1. Proovivõtt

const sample = S.sampling({
    eventCount: 100000,
    percent: 5
});

const errorPercent = S.countingError({
    eventCount: 100000,
    percent: 5
});

const noSampling = S.countingError({
    eventCount: 100000,
    percent: 100
});

console.log('Proovivõtt:');
console.table(sample);

console.log('Loendamise viga:');

console.table({
    sampling5: errorPercent,
    sampling100: noSampling
});

on(
    'stored events',
    sample.still,
    5000
);

on(
    'item count',
    sample.itemCount,
    20
);

on(
    'naive count',
    sample.naiveList,
    5000
);

on(
    'scaled count',
    sample.scaledList,
    100000
);

on(
    'sampling error',
    errorPercent,
    95
);

on(
    'no sampling error',
    noSampling,
    0
);

// 2. Automaatskaleerimine

const env = {
    startMin: 3,
    poolSize: 10,
    dbConnections: 50
};

const careless = S.reviewScaleRule({
    min: 1,
    max: undefined,
    outCooldownMin: 0,
    inCooldownMin: 0
}, env);

const careful = S.reviewScaleRule({
    min: 2,
    max: 4,
    outCooldownMin: 5,
    inCooldownMin: 10
}, env);

const wide = S.reviewScaleRule({
    min: 2,
    max: 6,
    outCooldownMin: 5,
    inCooldownMin: 10
}, env);

console.log('Automaatskaleerimise reeglid:');

console.table([
    {
        kind: 'careless',
        ok: careless.ok,
        errors: careless.problems.length
    },
    {
        kind: 'careful',
        ok: careful.ok,
        errors: careful.problems.length
    },
    {
        kind: 'wide',
        ok: wide.ok,
        errors: wide.problems.length
    }
]);

console.log('Halva reegli probleemid:');
console.table(careless.problems);

console.log('Liiga suure maksimumi probleemid:');
console.table(wide.problems);

on(
    'careless problems',
    careless.problems.length,
    4
);

on(
    'careless rejected',
    careless.ok,
    false
);

on(
    'careful accepted',
    careful.ok,
    true
);

on(
    'careful problems',
    careful.problems.length,
    0
);

on(
    'wide rejected',
    wide.ok,
    false
);

on(
    'wide problems',
    wide.problems.length,
    1
);

on(
    'database connections',
    wide.problems[0].includes('60 > 50'),
    true
);

// 3. Maksimaalne kuukulu

const maxCost = S.maxMonthCost({
    max: 4,
    eurPerInstanceDay: 0.4
});

console.log(
    'Maksimaalne kuukulu:',
    maxCost,
    'EUR'
);

on(
    'maximum monthly cost',
    maxCost,
    48
);

// 4. Skaleerimise suunad

console.log('Skaleerimise suunad:');
console.table(S.TWO_DIRECTIONS);

const stateful = S.doesScale({
    sessionsInMemory: true,
    filesOnDisk: true
});

const stateless = S.doesScale({});

console.log('Skaleerimise takistused:');

console.table([
    {
        kind: 'stateful',
        scales: stateful.scales,
        obstacles: stateful.obstacles.length
    },
    {
        kind: 'stateless',
        scales: stateless.scales,
        obstacles: stateless.obstacles.length
    }
]);

console.table(stateful.obstacles);

on(
    'stateful scales',
    stateful.scales,
    false
);

on(
    'stateful obstacles',
    stateful.obstacles.length,
    2
);

on(
    'stateless scales',
    stateless.scales,
    true
);

on(
    'stateless obstacles',
    stateless.obstacles.length,
    0
);

// 5. Kleepuv seanss

console.log('Kleepuva seansi probleemid:');
console.table(S.STICKY_COST);

on(
    'sticky problems',
    S.STICKY_COST.length,
    4
);

on(
    'restart problem',
    S.STICKY_COST.some(
        item => item.includes('KÕIK')
    ),
    true
);

// 6. Eksemplaride arv

const quiet = S.instancesNeeded({
    requestsPerSecond: 1,
    perInstance: 100
});

const busy = S.instancesNeeded({
    requestsPerSecond: 500,
    perInstance: 100
});

console.log('Eksemplaride arv:');

console.table([
    {
        requests: 1,
        capacity: 100,
        instances: quiet
    },
    {
        requests: 500,
        capacity: 100,
        instances: busy
    }
]);

on(
    'quiet instances',
    quiet,
    2
);

on(
    'busy instances',
    busy,
    6
);

console.log(
    'Miks ühest eksemplarist ei piisa:'
);

console.table(S.ONE_IS_NEVER_ENOUGH);

on(
    'availability reasons',
    S.ONE_IS_NEVER_ENOUGH.length,
    3
);

// 7. Eelarve

console.log('Eelarve:');
console.table(S.BUDGET);

on(
    'budget does not stop',
    S.BUDGET.does_not.includes('ei peata'),
    true
);

// 8. Kuu kulud

const withOutput = S.spendPerMonth({
    appServiceEurPerDay: 0.4,
    dbEurPerDay: 0.5,
    storageGb: 50,
    outputGb: 300
});

const withoutOutput = S.spendPerMonth({
    appServiceEurPerDay: 0.4,
    dbEurPerDay: 0.5,
    storageGb: 50,
    outputGb: 0
});

console.log('Kuu kulud:');

console.table([
    {
        kind: 'withOutput',
        ...withOutput
    },
    {
        kind: 'withoutOutput',
        ...withoutOutput
    }
]);

on(
    'service cost',
    withOutput.services,
    27
);

on(
    'storage cost',
    withOutput.retention,
    0.9
);

on(
    'output cost',
    withOutput.output,
    16.2
);

on(
    'total cost',
    withOutput.total,
    44.1
);

on(
    'no output cost',
    withoutOutput.output,
    0
);

on(
    'total without output',
    withoutOutput.total,
    27.9
);

console.log(S.TERMINATION_RULE);

on(
    'cleanup rule',
    S.TERMINATION_RULE.includes(
        'ressursirühma kustutamisega'
    ),
    true
);

finish();