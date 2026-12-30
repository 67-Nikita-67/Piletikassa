import { createServer } from 'node:http';
import * as M from '../runtime/metrics.js';

import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

let number = 0;

const server = createServer(async (req, res) => {
    number++;

    if (number % 25 === 0) {
        res.statusCode = 500;
        res.end('error');

        return;
    }

    if (number % 20 === 0) {
        await sleep(120);
    }

    res.end('ok');
});

await new Promise(resolve => {
    server.listen(0, '127.0.0.1', resolve);
});

const url = `http://127.0.0.1:${server.address().port}`;

const metrics = M.makeMetrics();

try {
    for (let i = 0; i < 100; i++) {
        const start = performance.now();

        const response = await fetch(url);

        await response.text();

        metrics.add({
            durationMs: performance.now() - start,
            err: response.status >= 500
        });
    }
} finally {
    await new Promise(resolve => server.close(resolve));
}

const real = metrics.summary();

console.log('Päris server: 100 päringut');
console.table(real);

on('requests', real.requests, 100);
on('errors', real.errorCount, 4);
on('error rate', real.errorRatePercent, 4);
on('percentile order', real.p99 >= real.p95, true);

const small = M.makeMetrics();

for (let i = 0; i < 9; i++) {
    small.add({ durationMs: 10 });
}

small.add({ durationMs: 2000 });

const smallResult = small.summary();

console.log('Üheksa kiiret ja üks aeglane:');
console.table(smallResult);

on('average', smallResult.average, 209);
on('p50', smallResult.p50, 10);
on('p99', smallResult.p99, 2000);

const fivePercent = M.makeMetrics();

for (let i = 0; i < 19; i++) {
    fivePercent.add({ durationMs: 10 });
}

fivePercent.add({ durationMs: 2000 });

const model = fivePercent.summary();

console.log('5% aeglaseid päringuid:');
console.table(model);

on('model p95', model.p95, 10);
on('model p99', model.p99, 2000);

const alerts = [
    { requests: 500, errorRatePercent: 1, p95: 180 },
    { requests: 500, errorRatePercent: 12, p95: 180 },
    { requests: 500, errorRatePercent: 1, p95: 900 },
    { requests: 3, errorRatePercent: 33, p95: 900 }
].map(row => ({
    ...row,
    ...M.shouldAlert(row)
}));

console.log('Hoiatused:');
console.table(alerts);

on('normal alert', alerts[0].warnOn, false);
on('error alert', alerts[1].warnOn, true);
on('slow alert', alerts[2].warnOn, true);
on('too few requests', alerts[3].warnOn, false);

const sent = [];

const reporter = M.makeErrorReporter({
    send: row => sent.push(row),
    limitPerMinute: 3,
    now: () => 0
});

let firstId;

for (let i = 1; i <= 100; i++) {
    const err = new Error(`Ostu ${4700 + i} ei leitud`);

    err.name = 'NotFoundError';
    err.where = 'orderRepo.findById';

    firstId = reporter.report(err, {
        requestId: `r-${i}`,
        route: '/api/orders/:id'
    });
}

const dbError = new Error('Andmebaasi ühendus katkes');

dbError.name = 'DbError';

reporter.report(dbError);

console.log('Vearaportid:');

console.table({
    total: 101,
    groups: reporter.groupCount(),
    sent: reporter.sent(),
    firstGroup: reporter.times(firstId)
});

on('error groups', reporter.groupCount(), 2);
on('sent reports', reporter.sent(), 4);
on('group count', reporter.times(firstId), 100);

const a = M.fingerprint({
    name: 'Error',
    message: 'Seanss a1b2c3d4e5 aegus'
});

const b = M.fingerprint({
    name: 'Error',
    message: 'Seanss ff00aa11bb aegus'
});

on('hash normalization', a, b);

const context = M.cleanContext({
    requestId: 'r-1',
    route: '/api/orders',
    userId: 42,
    email: 'test@example.com',
    password: 'test'
});

console.log('Puhastatud kontekst:');
console.table(context);

on(
    'context',
    Object.keys(context).sort(),
    ['requestId', 'route', 'userId']
);

console.log('Neli kuldset signaali:');
console.table(M.FOUR_SIGNALS);

on('signals', M.FOUR_SIGNALS.length, 4);
on('saturation', M.FOUR_SIGNALS.includes('saturation'), true);

finish();