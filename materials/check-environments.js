import express from 'express';

import { createCheck } from './c12-check.js';

import * as E from '../deploy/environments.js';

const { on, finish } = createCheck();

async function measureError(mode) {
    const previousEnv = process.env.NODE_ENV;

    process.env.NODE_ENV = mode;

    const app = express();

    app.get('/crash', () => {
        throw new Error('C15_TEST_ERROR');
    });

    const server = app.listen(
        0,
        '127.0.0.1'
    );

    try {
        await new Promise(resolve =>
            server.once('listening', resolve)
        );

        const port = server.address().port;

        const response = await fetch(
            `http://127.0.0.1:${port}/crash`
        );

        const body = await response.text();

        return {
            mode,
            status: response.status,

            bytes: Buffer.byteLength(body),

            stack:
                body.includes('C15_TEST_ERROR')
        };

    } finally {
        await new Promise(resolve =>
            server.close(resolve)
        );

        if (previousEnv === undefined) {
            delete process.env.NODE_ENV;
        } else {
            process.env.NODE_ENV = previousEnv;
        }
    }
}

const development =
    await measureError('development');

const production =
    await measureError('production');

console.log('Expressi vea vastused:');

console.table([
    development,
    production
]);

on('development status',
    development.status, 500);

on('production status',
    production.status, 500);

on('development stack',
    development.stack, true);

on('production stack',
    production.stack, false);

on('production smaller',
    production.bytes < development.bytes, true);

// Seadistus

const env = {
    DB_URL: 'mysql://demo',
    SESSION_SECRET: 'demo-test-value',
    NODE_ENV: 'production',
    PORT: '8080'
};

const config = E.readEnvConfig(env);

console.log('Tootmise seaded:');

console.table({
    env: config.env,
    port: config.port,
    cache: config.cache,
    err: config.err,
    logLevel: config.logLevel
});

on('env', config.env, 'production');
on('port', config.port, 8080);
on('cache', config.cache, 'on');

on(
    'development cache',
    E.readEnvConfig({
        ...env,
        NODE_ENV: 'development'
    }).cache,
    'off'
);

let missing = false;

try {
    E.readEnvConfig({
        DB_URL: 'mysql://demo'
    });
} catch (error) {
    missing =
        error.message.includes('SESSION_SECRET');

    console.log(error.message);
}

on('missing secret', missing, true);

let wrongEnv = false;

try {
    E.readEnvConfig({
        ...env,
        NODE_ENV: 'unknown'
    });
} catch (error) {
    wrongEnv =
        error instanceof RangeError;
}

on('unknown environment', wrongEnv, true);

// Vaikeväärtused

const defaults = [
    'PORT',
    'LOG_LEVEL',
    'NODE_ENV',
    'SESSION_SECRET',
    'DB_PASSWORD',
    'API_KEY'
].map(name => ({
    name,
    allowed: E.isAllowedDefault(name)
}));

console.log('Vaikeväärtused:');
console.table(defaults);

on('PORT default', defaults[0].allowed, true);
on('LOG_LEVEL default', defaults[1].allowed, true);
on('secret default', defaults[3].allowed, false);
on('password default', defaults[4].allowed, false);
on('key default', defaults[5].allowed, false);

// Majutus

const hosting = [
    'paas',
    'vps',
    'edge'
].map(model => E.jobsForYou(model));

console.log('Majutuse vastutus:');

console.table(
    hosting.map(item => ({
        model: item.model,
        yours: item.jobCount,
        provider: item.providerCount
    }))
);

on('jobs total', E.JOBS.length, 9);
on('PaaS jobs', hosting[0].jobCount, 2);
on('VPS jobs', hosting[1].jobCount, 9);
on('edge jobs', hosting[2].jobCount, 1);

const choices = [
    {
        kind: 'learning',

        result: E.adviseHosting({
            learningGoal: true
        })
    },
    {
        kind: 'one person',

        result: E.adviseHosting({
            team: 1
        })
    },
    {
        kind: 'filesystem',

        result: E.adviseHosting({
            team: 1,
            needsFilesystem: true
        })
    },
    {
        kind: 'team',

        result: E.adviseHosting({
            team: 3
        })
    }
];

console.log('Majutuse valik:');
console.table(choices);

on('learning VPS', choices[0].result, 'vps');
on('one person edge', choices[1].result, 'edge');
on('filesystem PaaS', choices[2].result, 'paas');
on('team PaaS', choices[3].result, 'paas');

finish();