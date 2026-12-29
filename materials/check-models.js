import { createServer } from 'node:http';
import { createCheck } from './c12-check.js';
import * as M from '../cloud/models.js';

const { on, finish } = createCheck();

const models = Object.keys(M.MODELS);

const responsibility = models.map(model => ({
    model,
    yourLayers: M.yourLayers(model),
    providerLayers: 8 - M.yourLayers(model),
    data: M.whoManages(model, 'data'),
    access: M.whoManages(model, 'access')
}));

console.log('Vastutuse jaotus:');
console.table(responsibility);

on('layers', M.LAYERS.length, 8);

on('iaas', M.yourLayers('iaas'), 5);
on('paas', M.yourLayers('paas'), 3);
on('faas', M.yourLayers('faas'), 3);
on('saas', M.yourLayers('saas'), 2);

on(
    'data',
    models.every(m => M.whoManages(m, 'data') === 'you'),
    true
);

on(
    'access',
    models.every(m => M.whoManages(m, 'access') === 'you'),
    true
);

on(
    'paas os',
    M.whoManages('paas', 'operating system'),
    'provider'
);

on(
    'iaas os',
    M.whoManages('iaas', 'operating system'),
    'you'
);

const choices = [
    {
        kind: 'WebSocket',
        model: M.suitableModel({
            persistentConnection: true
        })
    },
    {
        kind: 'Rare use',
        model: M.suitableModel({
            rareUse: true
        })
    },
    {
        kind: 'Own OS',
        model: M.suitableModel({
            own_os: true
        })
    },
    {
        kind: 'Ready made',
        model: M.suitableModel({
            readyMadeSolution: true
        })
    }
];

console.log('Mudeli valik:');
console.table(choices);

on('websocket', choices[0].model, 'paas');
on('rare', choices[1].model, 'faas');
on('os', choices[2].model, 'iaas');
on('ready', choices[3].model, 'saas');

const server = createServer((req, res) => {
    res.end('OK');
});

await new Promise(resolve => {
    server.listen(0, '127.0.0.1', resolve);
});

const url = `http://127.0.0.1:${server.address().port}/`;

const times = [];

try {
    await fetch(url).then(r => r.text());

    for (let i = 0; i < 20; i++) {
        const start = performance.now();

        await fetch(url).then(r => r.text());

        times.push(performance.now() - start);
    }
} finally {
    await new Promise(resolve => {
        server.close(resolve);
    });
}

times.sort((a, b) => a - b);

const localRtt = Math.round(
    ((times[9] + times[10]) / 2) * 100
) / 100;

console.log('Kohalik RTT:', localRtt, 'ms');

const regions = M.regionRtt();

console.log('Piirkondade minimaalne RTT:');
console.table(regions);

on('local measurement', localRtt >= 0, true);

on(
    'nearest',
    regions[0].code,
    'sweden-central'
);

on(
    'dublin',
    M.minRttMs(2003),
    20
);

on(
    'singapore',
    M.minRttMs(9269),
    92.7
);

on(
    'amsterdam',
    M.minRttMs(1458),
    14.6
);

on(
    'virginia',
    M.minRttMs(7239),
    72.4
);

const personal = M.pickRegion({
    personalData: true
});

const normal = M.pickRegion({
    personalData: false
});

console.log('Isikuandmetega:');
console.table(personal);

console.log('Isikuandmeteta:');
console.table(normal);

on('personal choices', personal.inChoice, 3);
on('normal choices', normal.inChoice, 5);

on('personal region', personal.code, 'sweden-central');
on('normal region', normal.code, 'sweden-central');

on('eu dublin', M.isInEurope('north-europe'), true);
on('eu virginia', M.isInEurope('east-us'), false);

console.log('Tsoonid ja piirkonnad:');
console.table(M.TIERS);

console.log(M.ZONE_LIMIT);
console.log(M.BACKUP_RULE);

finish();