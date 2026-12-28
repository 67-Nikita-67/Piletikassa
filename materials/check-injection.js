import * as S from '../security/injection.js';

import {
    start
} from './vulnerable-server.js';

import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

const server = await start();
const measured = [];

try {
    for (const [i, point] of S.INPUTS.entries()) {
        const marker = `<i>probe${i}</i>`;
        const [method, path] = point.route.split(' ');

        let url = server.vulnerable + path;

        const options = {
            method,
            headers: {
                cookie: 'session=s-mari'
            }
        };

        if (point.from === 'query') {
            url += `?${point.name}=${encodeURIComponent(marker)}`;
        }

        if (point.from === 'body') {
            options.headers['content-type'] = 'application/json';

            options.body = JSON.stringify({
                [point.name]: marker
            });
        }

        if (point.from === 'cookie') {
            options.headers.cookie = `${point.name}=${marker}`;
        }

        if (point.from === 'stored row') {
            server.data.comments.push(marker);
        }

        const response = await fetch(url, options);
        const body = await response.text();

        const reaches = body.includes(marker)
            || JSON.stringify(server.data).includes(marker);

        measured.push({
            route: point.route,
            from: point.from,
            name: point.name,
            forgotten: point.forgotten,
            measured: reaches
        });

        on(point.name, reaches, point.forgotten);
    }
} finally {
    await server.close();
}

console.log('Rünnakupind:');
console.table(measured);

on('Sisendite arv', S.INPUTS.length, 6);
on('Unustatud sisendid',
    measured.filter(row => row.measured).length, 4);

on('Konstant', S.isTrusted('constant in code'), true);
on('Andmebaas', S.isTrusted('our database'), false);
on('API', S.isTrusted('API response'), false);

on('SQL näited', S.ATTEMPTS.length, 4);

const allowed = ['start', 'name', 'price'];

on('Lubatud', S.fromWhitelist('price', allowed, 'start'), 'price');
on('Tundmatu', S.fromWhitelist('password', allowed, 'start'), 'start');
on('Tühi', S.fromWhitelist('', allowed, 'start'), 'start');
on('Vale kuju', S.fromWhitelist('price; test', allowed, 'start'), 'start');

on('Metamärgid', S.SHELL_METACHARS.length >= 10, true);

for (const value of ['a;b', 'a|b', 'a&b', 'a\nb', 'a>b']) {
    on(value, S.needsShell(value), true);
}

on('Failinimi', S.needsShell('pilt-2026.png'), false);

on('Kuus kohta', S.FAMILY.length, 6);

on('SQL', S.fix('SQL').includes('parameetriseeritud'), true);
on('Shell', S.fix('shell').includes('execFile'), true);
on('HTML', S.fix('HTML').includes('textContent'), true);
on('JSON', S.fix('JSON') !== null, true);
on('Logi', S.fix('logLine') !== null, true);
on('NoSQL', S.fix('NoSQL-filter') !== null, true);
on('Tundmatu parser', S.fix('other'), null);

console.log('Üks muster, kuus kohta:');
console.table(S.FAMILY);

on('OWASP arv', S.OWASP.length, 10);
on('OWASP esimene',
    S.OWASP[0].name, 'katkine ligipääsu kontroll');

on('OWASP teine', S.OWASP[1].name, 'vale seadistus');
on('OWASP viies', S.OWASP[4].name, 'süstimine');

on('Katmata', S.uncovered(), []);
on('Katmata näide',
    S.uncovered([{ nr: 1, where: null }]), [1]);

console.table(S.OWASP);

finish();