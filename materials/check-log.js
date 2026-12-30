import { createServer } from 'node:net';
import { connect } from 'node:net';

import { makeHealth, withTimeout } from '../runtime/health.js';
import * as L from '../runtime/log.js';
import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

const sockets = new Set();

async function open(silent) {
    const server = createServer(socket => {
        sockets.add(socket);

        socket.once('close', () => sockets.delete(socket));

        if (!silent) {
            socket.end('tere');
        }
    });

    await new Promise(resolve => {
        server.listen(0, '127.0.0.1', resolve);
    });

    return {
        server,
        port: server.address().port
    };
}

const healthy = await open(false);
const silent = await open(true);
const refusing = await open(false);

await new Promise(resolve => {
    refusing.server.close(resolve);
});

let port = healthy.port;

const dependencies = {
    db: () => new Promise((resolve, reject) => {
        const socket = connect(port, '127.0.0.1');

        sockets.add(socket);

        socket.once('close', () => sockets.delete(socket));

        socket.once('data', () => {
            socket.destroy();
            resolve();
        });

        socket.once('error', reject);
    }),

    queue: async () => {}
};

const unlimited = makeHealth({ dependencies });

const limited = makeHealth({
    dependencies: L.withLimit(dependencies, 400)
});

async function measure(name, mode, health) {
    const start = performance.now();

    let result;

    try {
        result = await withTimeout(
            health.ready(),
            1500
        );
    } catch {
        result = {
            code: 'timeout',
            dependencies: { db: 'unknown' }
        };
    }

    return {
        database: name,
        limit: mode,
        alive: health.alive().state,
        code: result.code,
        ms: Math.round(performance.now() - start),
        db: result.dependencies.db
    };
}

const measurements = [];

try {
    for (const [name, selectedPort] of [
        ['terve', healthy.port],
        ['keeldub', refusing.port],
        ['vaikib', silent.port]
    ]) {
        port = selectedPort;

        measurements.push(
            await measure(name, 'piirita', unlimited)
        );

        measurements.push(
            await measure(name, '400 ms', limited)
        );
    }

    console.log('Tervisekontroll:');
    console.table(measurements);

    on('healthy', measurements[1].code, 200);
    on('refusing', measurements[3].code, 503);
    on('silent unlimited', measurements[4].code, 'timeout');
    on('silent limited', measurements[5].code, 503);
    on('silent database', measurements[5].db, 'broken');
    on('time limit', measurements[5].ms < 1000, true);

    on(
        'alive',
        measurements.every(row => row.alive === 'alive'),
        true
    );

    port = healthy.port;

    const recovered = await limited.ready();

    console.log('Taastumine:');
    console.table(recovered.dependencies);

    on('recovery', recovered.code, 200);
} finally {
    for (const socket of sockets) {
        socket.destroy();
    }

    await Promise.all([
        new Promise(resolve => healthy.server.close(resolve)),
        new Promise(resolve => silent.server.close(resolve))
    ]);
}

const rows = [];

const logger = L.makeLogger({
    level: 'info',
    out: row => rows.push(row)
});

const record = logger('info', 'Ost tehtud', {
    requestId: 'req-1',
    userId: 42,
    user: {
        email: 'test@example.com',
        password: 'test-password'
    },
    headers: {
        authorization: 'Bearer test-token'
    },
    card: 'test-card',
    amount: 24
});

const debug = logger('debug', 'Sisemine samm', {
    requestId: 'req-1'
});

console.log('Puhastatud logi:');
console.log(JSON.stringify(record, null, 2));

console.log('Logimise tasemed:');

console.table({
    development: L.adviseLevel('development'),
    production: L.adviseLevel('production'),
    debugWritten: debug !== null,
    rows: rows.length
});

on('json', typeof JSON.parse(rows[0]), 'object');
on('required fields', L.REQUIRED_FIELDS.every(x => x in record), true);
on('user id', record.userId, 42);
on('email', record.user.email, '[eemaldatud]');
on('password', record.user.password, '[eemaldatud]');
on('authorization', record.headers.authorization, '[eemaldatud]');
on('card', record.card, '[eemaldatud]');
on('debug', debug, null);
on('one log row', rows.length, 1);
on('development', L.adviseLevel('development'), 'debug');
on('production', L.adviseLevel('production'), 'info');
on('forbidden fields', L.FORBIDDEN_FIELDS.length, 9);
on('changes', Object.keys(L.CHANGES).length, 5);

finish();