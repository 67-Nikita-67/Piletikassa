import { createServer } from 'node:http';
import { connect } from 'node:net';

import * as R from '../runtime/resilience.js';
import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

let id = 0;
let dependenciesClosed = false;
let closer;

let requestStarted;

const started = new Promise(resolve => {
    requestStarted = resolve;
});

const server = createServer(async (req, res) => {
    await closer.middleware(req, res, async () => {
        const myId = ++id;

        closer.started(myId);

        requestStarted();

        await sleep(400);

        res.end(`ready ${myId}`);

        closer.finished(myId);
    });
});

closer = R.makeShutdown({
    server,

    closeDependencies: async () => {
        dependenciesClosed = true;
    },

    limitMs: 3000
});

await new Promise(resolve => {
    server.listen(0, '127.0.0.1', resolve);
});

const port = server.address().port;

const socket = connect(port, '127.0.0.1');

let received = '';

const completed = new Promise((resolve, reject) => {
    socket.setEncoding('utf8');

    socket.on('data', chunk => {
        received += chunk;
    });

    socket.on('end', resolve);
    socket.on('error', reject);
});

await new Promise(resolve => socket.once('connect', resolve));

socket.write(
    'GET /purchase HTTP/1.1\r\n' +
    'Host: localhost\r\n' +
    'Connection: keep-alive\r\n\r\n'
);

await started;

const pendingBefore = closer.pendingCount();

const closing = closer.close();

socket.write(
    'GET /purchase2 HTTP/1.1\r\n' +
    'Host: localhost\r\n' +
    'Connection: close\r\n\r\n'
);

const newConnection = await new Promise(resolve => {
    const next = connect(port, '127.0.0.1');

    next.once('connect', () => {
        next.destroy();
        resolve('connected');
    });

    next.once('error', () => {
        resolve('not connected');
    });
});

await completed;

const closed = await closing;

const oldFinished = received.includes('ready 1');

const secondStatus = received.includes('503 Service Unavailable')
    ? 503
    : null;

console.log('Serveri seiskamine:');

console.table({
    pendingBefore,
    oldFinished,
    openConnection: secondStatus,
    newConnection,
    waitedMs: closed.waitedMs,
    pendingLeft: closed.pendingLeft,
    dependenciesClosed
});

on('pending', pendingBefore, 1);
on('old request', oldFinished, true);
on('existing connection', secondStatus, 503);
on('new connection', newConnection, 'not connected');
on('waited', closed.waitedMs >= 300, true);
on('pending left', closed.pendingLeft, 0);
on('dependencies closed', dependenciesClosed, true);
on('second close', (await closer.close()).already, true);

const breaker = R.makeCircuitBreaker({
    threshold: 3,
    openMs: 500
});

const durations = [];

for (let i = 0; i < 4; i++) {
    const start = performance.now();

    await breaker.call(async () => {
        await sleep(120);

        throw new Error('Sõltuvus maas');
    }).catch(() => {});

    durations.push(Math.round(performance.now() - start));
}

console.log('Kaitselüliti:');

console.table(
    durations.map((ms, index) => ({
        call: index + 1,
        ms
    }))
);

console.log('Olek:', breaker.state());

on('first three calls', durations.slice(0, 3).every(x => x >= 100), true);
on('fourth call', durations[3] < 100, true);
on('breaker open', breaker.state(), 'open');

await sleep(550);

const recovered = await breaker.call(async () => 'ok');

console.log('Taastumine:', recovered, breaker.state());

on('recovery', recovered, 'ok');
on('closed after recovery', breaker.state(), 'closed');

const page = R.partiallyWorking({
    events: [{ id: 1 }],
    recommendations: null,
    prices: [{ id: 1 }]
});

console.log('Osaline töö:');
console.table(page);

on('page visible', page.shown, true);
on('missing part', page.missing, ['recommendations']);
on('all missing', R.partiallyWorking({ a: null, b: null }).shown, false);

finish();