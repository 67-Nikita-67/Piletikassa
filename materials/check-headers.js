import * as H from '../security/headers.js';
import { start } from './vulnerable-server.js';
import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

const server = await start();

try {
    const vulnerable = await fetch(
        `${server.vulnerable}/health`
    );

    const fixed = await fetch(
        `${server.fixed}/health`
    );

    console.log('Turvapäiste võrdlus:');

    const rows = [
        ...Object.keys(H.HEADERS),
        ...H.REMOVE
    ].map(header => ({
        header,
        vulnerable: vulnerable.headers.get(header),
        fixed: fixed.headers.get(header)
    }));

    console.table(rows);

    on('X-Powered-By haavatav',
        vulnerable.headers.get('x-powered-by'), 'Express');

    on('X-Powered-By parandatud',
        fixed.headers.get('x-powered-by'), null);

    for (const header of Object.keys(H.HEADERS)) {
        on(header, fixed.headers.has(header), true);
    }

    async function sixAttempts(base) {
        const result = [];

        for (let i = 0; i < 6; i++) {
            const response = await fetch(
                `${base}/api/session`,
                {
                    method: 'POST',
                    headers: {
                        'content-type': 'application/json'
                    },
                    body: JSON.stringify({
                        email: 'demo@example.com',
                        password: 'wrong'
                    })
                }
            );

            result.push({
                attempt: i + 1,
                status: response.status,
                retryAfter: response.headers.get('retry-after')
            });
        }

        return result;
    }

    const a = await sixAttempts(server.vulnerable);
    const b = await sixAttempts(server.fixed);

    console.log('Haavatav server:');
    console.table(a);

    console.log('Parandatud server:');
    console.table(b);

    on('Kuues haavatav', a[5].status, 401);
    on('Kuues parandatud', b[5].status, 429);
    on('Retry-After', Boolean(b[5].retryAfter), true);

} finally {
    await server.close();
}

const headers = H.securityHeaders();

on('Kuus päist', Object.keys(headers).length, 6);
on('Täielik komplekt', H.gradeHeaders(headers).ok, true);
on('Puuduvad päised', H.gradeHeaders({}).missing.length, 6);

on(
    'Liigne päis',
    H.gradeHeaders({
        ...headers,
        'X-Powered-By': 'Express'
    }).tooMuch,
    ['X-Powered-By']
);

on('Nosniff', headers['X-Content-Type-Options'], 'nosniff');

on(
    'HSTS',
    headers['Strict-Transport-Security'],
    'max-age=31536000; includeSubDomains'
);

on(
    'Lühike HSTS',
    H.securityHeaders({ hstsSeconds: 300 })
        ['Strict-Transport-Security']
        .includes('max-age=300'),
    true
);

console.log('Sageduspiirangud:');
console.table(H.LIMITS);

on('Kolm piiri', Object.keys(H.LIMITS).length, 3);

on(
    'Sirvimise ja sisselogimise suhe',
    H.LIMITS.browsing.allowed / H.LIMITS.signIn.allowed,
    60
);

let clock = 1700000000000;

const limiter = H.makeRateLimiter({
    window: 60000,
    allowed: 3,
    now: () => clock
});

const attempts = Array.from({ length: 4 }, (_, i) => ({
    attempt: i + 1,
    ...limiter.check('user1')
}));

console.log('Libisev aken:');
console.table(attempts);

on(
    'Esimesed kolm',
    attempts.map(row => row.allowed),
    [true, true, true, false]
);

on('Retry', attempts[3].retryAfter, 60);
on('Teine kasutaja', limiter.check('user2').allowed, true);

clock += 61000;

on('Minut hiljem', limiter.check('user1').allowed, true);

console.log('Konto lukustamine:');

console.table(
    [4, 5, 6, 7, 50].map(failures => ({
        failures,
        minutes: H.lockMs(failures) / 60000
    }))
);

on('Neli katset', H.lockMs(4), 0);
on('Viis katset', H.lockMs(5), 60000);
on('Seitse katset', H.lockMs(7), 240000);
on('Lagi', H.lockMs(50), 3600000);

on('Saladused', H.NEVER_IN_GIT.length, 5);

on(
    'Saladused olemas',
    H.requireSecrets({ A: '1', B: '2' }, ['A', 'B']),
    { A: '1', B: '2' }
);

let missingError = '';

try {
    H.requireSecrets({ A: '1' }, ['A', 'B']);
} catch (error) {
    missingError = error.message;
}

on('Puuduv saladus', missingError.includes('B'), true);

const example = H.makeExample({
    DB_HOST: 'localhost',
    DB_PASSWORD: 'demo-secret',
    API_KEY: 'demo-key',
    PORT: '3000'
});

console.log('.env.example:');
console.log(example);

on('Parool puudub', example.includes('demo-secret'), false);
on('API võti puudub', example.includes('demo-key'), false);
on('Port jääb', example.includes('PORT=3000'), true);

finish();