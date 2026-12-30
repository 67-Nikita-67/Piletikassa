import express from 'express';

import {
    mkdtemp,
    writeFile,
    rm
} from 'node:fs/promises';

import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
    command,
    waitForJson
} from './c15-util.js';

import { createCheck } from './c12-check.js';

import * as R from '../deploy/release.js';

const { on, finish } = createCheck();

// 1. Nginxi seadistus

const badConfig = `
server {
    listen 80;
    location / {
        proxy_pass http://127.0.0.1:3000;
    }
}
`;

const goodConfig = `
server {
    listen 80;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;

    location / {
        proxy_pass http://127.0.0.1:3000;

        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
`;

const bad = R.auditProxy(badConfig);
const good = R.auditProxy(goodConfig);

console.log('Proxy seadistuse kontroll:');

console.table([
    {
        kind: 'bad',
        ok: bad.ok,
        missing: bad.missing.length
    },
    {
        kind: 'good',
        ok: good.ok,
        missing: good.missing.length
    }
]);

console.table(bad.breaks);

on('bad rejected', bad.ok, false);
on('bad missing', bad.missing.length, 4);
on('good accepted', good.ok, true);

const unsafe = goodConfig.replace(
    '$proxy_add_x_forwarded_for',
    '$http_x_forwarded_for'
);

on(
    'unsafe forwarded header',
    R.auditProxy(unsafe).missing,
    ['forwardedFor']
);

// 2. Kaks päris Express serverit

async function makeApp(trustProxy) {
    const app = express();

    app.set(
        'trust proxy',
        trustProxy ? 1 : false
    );

    app.get('/who', (req, res) => {
        res.json({
            ip: req.ip,
            protocol: req.protocol,

            forwardedFor:
                req.headers['x-forwarded-for'] ?? null
        });
    });

    const server = app.listen(0, '0.0.0.0');

    await new Promise(resolve =>
        server.once('listening', resolve)
    );

    return {
        server,
        port: server.address().port
    };
}

const trusting = await makeApp(true);
const untrusted = await makeApp(false);

const root = await mkdtemp(
    join(tmpdir(), 'c15-nginx-')
);

let container;

try {
    const nginx = `
server {
    listen 8080;

    add_header X-Content-Type-Options nosniff always;
    add_header X-Frame-Options DENY always;

    location /trusting/ {
        proxy_pass http://host.docker.internal:${trusting.port}/;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For 203.0.113.7;
        proxy_set_header X-Forwarded-Proto https;
    }

    location /untrusted/ {
        proxy_pass http://host.docker.internal:${untrusted.port}/;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For 203.0.113.7;
        proxy_set_header X-Forwarded-Proto https;
    }
}
`;

    const file = join(root, 'proxy.conf');

    await writeFile(file, nginx);

    container = await command('docker', [
        'run', '-d', '--rm',

        '-p', '127.0.0.1::8080',

        '--mount',
        `type=bind,source=${file.replaceAll('\\', '/')},target=/etc/nginx/conf.d/default.conf,readonly`,

        'nginx:alpine'
    ]);

    const address = await command('docker', [
        'port', container, '8080/tcp'
    ]);

    const first = await waitForJson(
        `http://${address}/trusting/who`
    );

    const second = await waitForJson(
        `http://${address}/untrusted/who`
    );

    console.log('Päris Nginx ja trust proxy:');

    console.table([
        {
            trustProxy: true,
            ...first.body
        },
        {
            trustProxy: false,
            ...second.body
        }
    ]);

    const securityHeaders = {
        contentType:
            first.headers.get('x-content-type-options'),

        frame:
            first.headers.get('x-frame-options')
    };

    console.log('Nginxi lisatud turvapäised:');
    console.table(securityHeaders);

    on('trusting ip',
        first.body.ip, '203.0.113.7');

    on('untrusted ip',
        second.body.ip !== '203.0.113.7', true);

    on('trusted protocol',
        first.body.protocol, 'https');

    on('untrusted protocol',
        second.body.protocol, 'http');

    on('forwarded header received',
        second.body.forwardedFor, '203.0.113.7');

    on('security header',
        securityHeaders.contentType, 'nosniff');

    on('frame header',
        securityHeaders.frame, 'DENY');

} finally {
    if (container) {
        await command('docker', [
            'rm', '-f', container
        ]).catch(() => {});
    }

    await Promise.all([
        new Promise(resolve =>
            trusting.server.close(resolve)
        ),
        new Promise(resolve =>
            untrusted.server.close(resolve)
        )
    ]);

    await rm(root, {
        recursive: true,
        force: true
    });
}

// 3. IP mudel

on(
    'last trusted forwarded IP',
    R.visibleIp({
        trustProxy: true,
        proxyIp: '172.17.0.2',
        forwardedFor:
            '203.0.113.66, 198.51.100.4'
    }),
    '198.51.100.4'
);

// 4. Sertifikaadid

const certificates = [60, 25, 0].map(days => ({
    days,
    ...R.certificateState(days)
}));

console.log('Sertifikaatide seis:');
console.table(certificates);

on(
    'certificate states',
    certificates.map(row => row.state),
    ['ok', 'renew', 'EXPIRED']
);

// 5. Väljalaskekontroll

const full = Object.fromEntries(
    R.CHECKLIST.map(item => [item.id, true])
);

const ready = R.check(full);

const incomplete = R.check({
    ...full,
    backup: false,
    monitoring: false
});

console.log('Väljalaskekontroll:');
console.table({ ready, incomplete });

console.table(R.CHECKLIST);

on('ready release', ready.release, true);
on('incomplete release', incomplete.release, false);

on(
    'missing checks',
    incomplete.missing,
    ['backup', 'monitoring']
);

on('checklist size', R.CHECKLIST.length, 7);

// 6. Kolm serverit

const tasks = [
    'security headers',
    'HTTP -> HTTPS redirect',
    'routes and business rules',
    'foreign keys and uniqueness'
].map(task => ({
    task,
    server: R.whoOwns(task)
}));

console.log('Kolme serveri vastutus:');
console.table(tasks);

on('security owner',
    tasks[0].server, 'webServer');

on('redirect owner',
    tasks[1].server, 'webServer');

on('business owner',
    tasks[2].server, 'appServer');

on('data owner',
    tasks[3].server, 'dbServer');

console.log(R.LAST_QUESTION);

finish();