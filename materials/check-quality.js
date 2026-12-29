import * as Q from '../security/quality.js';
import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

console.log('Testimise kihid:');
console.table(Q.LAYERS);

on('Kolm kihti', Object.keys(Q.LAYERS).length, 3);

on(
    'Unit test',
    Q.LAYERS.unit.gives,
    'kus VIGA ON'
);

on(
    'Integration',
    Q.LAYERS.integration.gives.includes('leping'),
    true
);

on(
    'Manual',
    Q.LAYERS.manual.not_given.includes('kordust'),
    true
);

on('Katvus', Q.COVERAGE_TRAP.includes('!='), true);

console.log('Katvus:', Q.COVERAGE_TRAP);

on('Neli liiki', Q.CASES.length, 4);

const cases = Q.casesFor({
    name: 'checkSeats',
    limits: {
        min: 1,
        max: 500
    }
});

console.log('Testijuhud:');
console.table(cases);

on('Kuus juhtu', cases.length, 6);

on(
    'Piirid',
    cases.filter(row => row.kind === 'boundary').length,
    2
);

on(
    'Üle piiri',
    cases.filter(row => row.kind === 'out of range').length,
    2
);

on(
    'Vale tüüp',
    cases.some(row => row.kind === 'wrong type'),
    true
);

on(
    'Piirideta',
    Q.casesFor({ name: 'example' }).length,
    2
);

function checkSeats(value) {
    return typeof value === 'number'
        && value >= 1
        && value <= 500;
}

for (const row of cases) {
    on(
        `${row.kind}: ${row.input}`,
        checkSeats(row.input),
        row.expected
    );
}

let defect = false;

function add(a, b) {
    return defect ? a : a + b;
}

const good = Q.injectAndCheck({
    run: () => ({
        ok: add(2, 3) === 5
    }),

    injectDefect: () => {
        defect = true;
    },

    restore: () => {
        defect = false;
    }
});

const bad = Q.injectAndCheck({
    run: () => ({
        ok: typeof add === 'function'
    }),

    injectDefect: () => {
        defect = true;
    },

    restore: () => {
        defect = false;
    }
});

const alreadyBroken = Q.injectAndCheck({
    run: () => ({
        ok: false
    }),

    injectDefect: () => {},
    restore: () => {}
});

console.log('Defekti süstimine:');

console.table({
    good,
    bad,
    alreadyBroken
});

on('Hea test', good.ok, true);
on('Nõrk test', bad.ok, false);
on('Nõrk põhjus', bad.reason.includes('EI NÄINUD'), true);
on('Katki enne', alreadyBroken.reason.includes('enne süsti'), true);
on('Taastatud', add(2, 3), 5);

console.log('Koodikvaliteedi tööriistad:');
console.table(Q.TOOLS);

on('Formatter', Q.TOOLS.formatter.debatable, true);

on(
    'TypeScript',
    Q.TOOLS.typeCheck.decides.includes('saab siin olla'),
    true
);

const dataChecks = [
    {
        pick: 'name',
        whatFor: 'payment'
    },
    {
        pick: 'personalCode',
        whatFor: 'statistics'
    },
    {
        pick: 'personalCode',
        whatFor: 'might need it someday'
    },
    {
        pick: 'amount',
        whatFor: 'required by law'
    }
];

console.log('Isikuandmete vajadus:');

console.table(dataChecks.map(row => ({
    ...row,
    ...Q.isNeeded(row)
})));

on('Makse', Q.isNeeded(dataChecks[0]).needed, true);
on('Statistika', Q.isNeeded(dataChecks[1]).needed, false);
on('Äkki vaja', Q.isNeeded(dataChecks[2]).needed, false);
on('Õiguslik kohustus', Q.isNeeded(dataChecks[3]).needed, true);

console.log('Säilitustähtajad:');
console.table(Q.DEADLINES);

on('Viis tähtaega', Object.keys(Q.DEADLINES).length, 5);
on('Ostud', Q.DEADLINES.order_record, '7 aastat');
on('Veebilogi', Q.DEADLINES.web_server_log, '30 päeva');

const now = 1700000000000;
const day = 86400000;

const entries = [
    { id: 'a', created: now - 40 * day },
    { id: 'b', created: now - 10 * day },
    { id: 'c', created: now - 60 * day }
];

const old = Q.expired(entries, {
    now,
    deadlineMs: 30 * day
});

console.log('Aegunud kirjed:');
console.table(old);

on(
    'Aegunud',
    old.map(row => row.id),
    ['a', 'c']
);

on(
    'Värsked',
    Q.expired(entries, {
        now,
        deadlineMs: 365 * day
    }).length,
    0
);

finish();