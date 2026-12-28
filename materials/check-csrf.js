import * as C from '../security/csrf.js';
import { start } from './vulnerable-server.js';
import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

const server = await start();

const cookie = 'session=s-mari';

async function purchase(base, token) {
    const headers = {
        'content-type': 'application/json',
        cookie,
        origin: 'https://other.example'
    };

    if (token) {
        headers['x-csrf-token'] = token;
    }

    return fetch(`${base}/api/orders`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ seatId: 42 })
    });
}

try {
    const vulnerable = await purchase(server.vulnerable);
    const fixed = await purchase(server.fixed);

    const tokenResponse = await fetch(
        `${server.fixed}/api/csrf`,
        { headers: { cookie } }
    );

    const { token } = await tokenResponse.json();

    const honest = await purchase(server.fixed, token);

    const anonymous = await fetch(
        `${server.fixed}/api/csrf`
    );

    console.log('CSRF kontroll:');

    console.table({
        vulnerable: vulnerable.status,
        fixed: fixed.status,
        withToken: honest.status,
        anonymous: anonymous.status,
        orders: server.data.orders.length
    });

    on('Haavatav', vulnerable.status, 201);
    on('Parandatud', fixed.status, 403);
    on('Märgiga', honest.status, 201);
    on('Anonüümne', anonymous.status, 401);
    on('Ostude arv', server.data.orders.length, 2);

} finally {
    await server.close();
}

console.log('SameSite:');

const sameSiteRows = [];

for (const sameSite of ['Strict', 'Lax', 'None']) {
    for (const method of ['GET', 'POST']) {
        const result = C.sameSiteEnough({
            method,
            sameSite
        });

        sameSiteRows.push({
            method,
            sameSite,
            ...result
        });
    }
}

console.table(sameSiteRows);

on('Strict POST',
    C.sameSiteEnough({ method: 'POST', sameSite: 'Strict' }).enough,
    true);

on('Lax POST',
    C.sameSiteEnough({ method: 'POST', sameSite: 'Lax' }).enough,
    true);

on('Lax GET',
    C.sameSiteEnough({ method: 'GET', sameSite: 'Lax' }).enough,
    false);

on('None POST',
    C.sameSiteEnough({ method: 'POST', sameSite: 'None' }).enough,
    false);

let clock = 1700000000000;
const day = 86400000;

const ring = C.makeSecretRing({
    periodMs: day,
    now: () => clock
});

const first = ring.makeToken('session-a');

on('Oma sessioon', ring.checkToken(first, 'session-a'), true);
on('Teine sessioon', ring.checkToken(first, 'session-b'), false);
on('Vale märk', ring.checkToken('invalid', 'session-a'), false);

clock += day;

const second = ring.makeToken('session-a');

const firstAfterOne = ring.checkToken(first, 'session-a');

clock += day;

const firstAfterTwo = ring.checkToken(first, 'session-a');
const secondAfterTwo = ring.checkToken(second, 'session-a');

console.log('Saladuse vahetus:');

console.table({
    firstAfterOne,
    firstAfterTwo,
    secondAfterTwo
});

on('Üks periood', firstAfterOne, true);
on('Kaks perioodi', firstAfterTwo, false);
on('Eelmine saladus', secondAfterTwo, true);

on('POST', C.needsCsrfToken('POST'), true);
on('DELETE', C.needsCsrfToken('DELETE'), true);
on('GET', C.needsCsrfToken('GET'), false);
on('HEAD', C.needsCsrfToken('HEAD'), false);
on('OPTIONS', C.needsCsrfToken('OPTIONS'), false);

console.log('Keelu loend:');

console.table(C.BYPASSES.map(row => ({
    ...row,
    passed: C.denyList(row.input)
})));

on('Ilmne sisend', C.denyList('<script>'), false);

for (const row of C.BYPASSES) {
    on(row.why, C.denyList(row.input), true);
}

const schema = {
    name: {
        type: 'string',
        required: true,
        maxLength: 160
    },

    seatCount: {
        type: 'number',
        required: true,
        min: 1,
        max: 500
    },

    sort: {
        type: 'string',
        allowed: ['start', 'name', 'price']
    }
};

const valid = C.validate({
    name: '  Sügiskontsert  ',
    seatCount: '12',
    sort: 'price',
    role: 'admin'
}, schema);

console.log('Puhastatud sisend:', valid);

on('Valideeritud', valid.ok, true);

on('Puhastatud', valid.clean, {
    name: 'Sügiskontsert',
    seatCount: 12,
    sort: 'price'
});

on('Tundmatu väli', valid.clean.role, undefined);

const invalid = [
    { seatCount: 10 },
    { name: '', seatCount: 10 },
    { name: 123, seatCount: 10 },
    { name: 'x', seatCount: 0 },
    { name: 'x', seatCount: 501 },
    { name: 'x', seatCount: 'abc' },
    { name: 'x', seatCount: true },
    { name: 'x', seatCount: 5, sort: 'unknown' }
];

for (const body of invalid) {
    on(JSON.stringify(body), C.validate(body, schema).ok, false);
}

const privateAddresses = [
    '0.0.0.0',
    '0.1.2.3',
    '10.0.0.1',
    '127.0.0.1',
    '169.254.169.254',
    '172.16.0.1',
    '172.31.255.254',
    '192.168.0.1',
    '::',
    '::1',
    'fc00::1',
    'fd12::1',
    'fe80::1',
    '::ffff:127.0.0.1',
    '::ffff:7f00:1',
    '::ffff:10.0.0.1'
];

const publicAddresses = [
    '8.8.8.8',
    '172.15.255.255',
    '172.32.0.1',
    '192.169.0.1',
    '2001:4860:4860::8888'
];

console.log('SSRF aadressid:');

const addressRows = [];

for (const ip of privateAddresses) {
    const result = C.isPrivateAddress(ip);

    addressRows.push({ ip, private: result });

    on(ip, result, true);
}

for (const ip of publicAddresses) {
    const result = C.isPrivateAddress(ip);

    addressRows.push({ ip, private: result });

    on(ip, result, false);
}

console.table(addressRows);

// DNS-i test: päris väliseid päringuid ei tehta.
const dns = {
    'example.com': ['93.184.215.14'],
    'internal.example': ['10.0.0.1'],
    'mixed.example': ['93.184.215.14', '127.0.0.1']
};

let lookups = 0;

const lookup = async host => {
    lookups++;

    if (!dns[host]) {
        throw new Error('ENOTFOUND');
    }

    return dns[host].map(address => ({ address }));
};

const external = await C.isAllowedExternalUrl(
    'https://example.com/image.png',
    { lookup }
);

on('Väline URL', external.ok, true);
on('Kontrollitud IP', external.address, '93.184.215.14');
on('Üks DNS kontroll', lookups, 1);

const refused = [
    'http://127.0.0.1/',
    'http://0.0.0.0/',
    'http://[::1]/',
    'http://[::ffff:127.0.0.1]/',
    'http://2130706433/',
    'http://169.254.169.254/',
    'file:///test.txt',
    'http://internal.example/',
    'http://mixed.example/',
    'http://missing.example/'
];

const results = [];

for (const url of refused) {
    const checked = await C.isAllowedExternalUrl(url, { lookup });

    results.push({ url, allowed: checked.ok });

    on(url, checked.ok, false);
}

console.log('SSRF URL kontroll:');
console.table(results);

finish();