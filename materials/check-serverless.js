import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

import { createCheck } from './c12-check.js';
import * as S from '../cloud/serverless.js';
import * as M from '../cloud/models.js';

const start = promisify(execFile);

const { on, finish } = createCheck();

// 1. Sidumised

console.log('Sidumise liigid:');
console.table(S.BINDING_KINDS);

console.log('Käsitsi ja sidumisega:');

console.table([
    {
        method: 'byHand',
        steps: S.TWO_SHAPES.byHand.length
    },
    {
        method: 'binding',
        steps: S.TWO_SHAPES.binding.length
    }
]);

on(
    'manual steps',
    S.TWO_SHAPES.byHand.length,
    5
);

on(
    'binding steps',
    S.TWO_SHAPES.binding.length,
    2
);

const f = S.makeFunction({
    trigger: 'http',
    inputs: ['event'],
    outputs: ['order', 'message']
});

const result = await f.start(
    { seatCount: 2 },

    async input => ({
        order: {
            seatCount: input.seatCount,
            state: 'pending'
        },

        message: 'pilet ostetud'
    })
);

console.log('Funktsiooni väljundid:');

console.log(result);

on('binding count', f.bindingCount, 4);

on(
    'order state',
    result.order.state,
    'pending'
);

on(
    'seat count',
    result.order.seatCount,
    2
);

on(
    'message',
    result.message,
    'pilet ostetud'
);

const emptyFunction = S.makeFunction({
    trigger: 'http',
    outputs: ['log']
});

const emptyResult =
    await emptyFunction.start(
        {},
        async () => ({})
    );

on(
    'missing output',
    emptyResult.log,
    null
);

let missingTrigger = false;

try {
    S.makeFunction({});
} catch (error) {
    missingTrigger =
        error instanceof RangeError;
}

on(
    'missing trigger',
    missingTrigger,
    true
);

// 2. Mälu mõju

const memory128 = S.gbSeconds({
    calls: 1000000,
    lengthMs: 200,
    memMb: 128
});

const memory512 = S.gbSeconds({
    calls: 1000000,
    lengthMs: 200,
    memMb: 512
});

console.log('Mälu mõju:');

console.table([
    {
        memory: 128,
        calls: 1000000,
        timeMs: 200,
        gbs: memory128
    },
    {
        memory: 512,
        calls: 1000000,
        timeMs: 200,
        gbs: memory512
    }
]);

on('128 MB', memory128, 25000);
on('512 MB', memory512, 100000);

on(
    'memory ratio',
    memory512 / memory128,
    4
);

// 3. Ümardamine

const time10 = S.gbSeconds({
    calls: 1,
    lengthMs: 10,
    memMb: 128
});

const time100 = S.gbSeconds({
    calls: 1,
    lengthMs: 100,
    memMb: 128
});

const memory130 = S.gbSeconds({
    calls: 1,
    lengthMs: 100,
    memMb: 130
});

const memory256 = S.gbSeconds({
    calls: 1,
    lengthMs: 100,
    memMb: 256
});

console.log('Ümardamine:');

console.table({
    time10,
    time100,
    memory130,
    memory256
});

on(
    'time rounding',
    time10,
    time100
);

on(
    'memory rounding',
    memory130,
    memory256
);

// 4. Kuu maksumus

const small = S.costPerMonth({
    calls: 200000,
    lengthMs: 120,
    memMb: 128
});

const big = S.costPerMonth({
    calls: 5000000,
    lengthMs: 300,
    memMb: 512
});

console.log('Kuu maksumus:');

console.table({
    small,
    big
});

on(
    'small within quota',
    small.freeInside,
    true
);

on(
    'small cost',
    small.usd,
    0
);

on(
    'big outside quota',
    big.freeInside,
    false
);

on(
    'big GB seconds',
    big.gbs,
    750000
);

on(
    'big cost',
    big.usd,
    6.4
);

// 5. Node protsessi käivitamine

const measurements = [];

for (let i = 0; i < 5; i++) {
    const begin = performance.now();

    await start(process.execPath, [
        '-e',
        '0'
    ]);

    measurements.push(
        performance.now() - begin
    );
}

measurements.sort((a, b) => a - b);

const median = Number(
    measurements[2].toFixed(2)
);

console.log('Node protsessi käivitus:');

console.table(
    measurements.map((ms, index) => ({
        measurement: index + 1,
        ms: Number(ms.toFixed(2))
    }))
);

console.log('Mediaan:', median, 'ms');

on(
    'node start positive',
    median > 0,
    true
);

console.log('Külmkäivituse lahendused:');
console.table(S.COLD_START_CURE);

// 6. Edge runtime

console.log('Edge:');
console.log(S.EDGE);

console.log('Edge hoidlad:');
console.table(S.EDGE_STORE);

const fileRuntime = S.suitableRuntime({
    needsFile: true
});

const cpuRuntime = S.suitableRuntime({
    cpuMs: 400
});

const worldwideRuntime = S.suitableRuntime({
    cpuMs: 5,
    usersWorldwide: true
});

const rareRuntime = S.suitableRuntime({
    cpuMs: 5,
    requestsPerSecond: 0.2
});

console.log('Käituskeskkonna valik:');

console.table([
    {
        kind: 'needsFile',
        runtime: fileRuntime
    },
    {
        kind: 'cpuMs400',
        runtime: cpuRuntime
    },
    {
        kind: 'worldwide',
        runtime: worldwideRuntime
    },
    {
        kind: 'rareUse',
        runtime: rareRuntime
    }
]);

on(
    'file runtime',
    fileRuntime,
    'Node — App Service or Functions'
);

on(
    'CPU runtime',
    cpuRuntime,
    'App Service'
);

on(
    'worldwide runtime',
    worldwideRuntime,
    'edge — V8 isolate near the user'
);

on(
    'rare runtime',
    rareRuntime,
    'Functions on consumption plan'
);

// 7. Latentsuse võrdlus

const dublinKm =
    M.REGIONS['north-europe'].km;

const dublinRtt =
    M.minRttMs(dublinKm);

const edgeRtt =
    M.minRttMs(30);

const trips = 3;

const dublinTotal = Number(
    (dublinRtt * trips).toFixed(1)
);

const edgeTotal = Number(
    (edgeRtt * trips).toFixed(1)
);

const saved = Number(
    (dublinTotal - edgeTotal).toFixed(1)
);

console.log('Kolm edasi-tagasi käiku:');

console.table({
    dublin: dublinTotal,
    edge: edgeTotal,
    saved
});

on('Dublin RTT', dublinTotal, 60);
on('edge RTT', edgeTotal, 0.9);
on('saved time', saved, 59.1);

on(
    'edge limitation',
    S.EDGE_LIMIT.includes('andmed jäävad'),
    true
);

on(
    'idempotency',
    S.BINDING_LIMIT.includes(
        'idempotentsus on ikka sinu'
    ),
    true
);

finish();