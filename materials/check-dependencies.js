import { readFileSync } from 'node:fs';

import * as D from '../security/dependencies.js';

import {
    RANGE,
    INSTALL,
    BUILT_IN
} from './dependency-tables.js';

import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

console.log('Versioonid:');
console.table(RANGE);

console.log('Paigaldamine:');
console.table(INSTALL);

console.log('Node sisseehitatud tööriistad:');
console.table(BUILT_IN);

on('Versioonid', Object.keys(RANGE).length, 4);
on('Ohumärgid', D.RED_FLAGS.length, 6);

const trustedPackage = D.gradePackage({
    ageInDays: 900,
    postinstall: false,
    store: 'github.com/example',
    downloadsPerWeek: 5000000,
    lastReleaseMonthsAgo: 1
});

const suspicious = D.gradePackage({
    ageInDays: 3,
    postinstall: true,
    store: null,
    downloadsPerWeek: 12,
    lastReleaseMonthsAgo: 0
});

console.log('Pakettide hindamine:');

console.table({
    trusted: trustedPackage,
    suspicious
});

on('Hea pakett', trustedPackage.ok, true);
on('Kahtlane pakett', suspicious.ok, false);
on('Neli ohumärki', suspicious.findings.length, 4);

on(
    'Hüljatud pakett',
    D.gradePackage({
        lastReleaseMonthsAgo: 40
    }).findings.includes('abandoned'),
    true
);

on(
    'Typosquatting',
    D.gradePackage({
        typosquatting: true
    }).findings.includes('typosquatting'),
    true
);

// Fikseeritud testandmed, mitte päris auditi tulemus.
const sample = D.readAudit({
    metadata: {
        vulnerabilities: {
            info: 0,
            low: 0,
            moderate: 14,
            high: 0,
            critical: 0,
            total: 14
        },
        dependencies: {
            total: 814
        }
    }
});

console.log('Auditi testandmed:');
console.table(sample);

on('Pakette', sample.packages, 814);
on('Nõrkusi', sample.weaknesses, 14);
on('Raskeid', sample.hard, 0);
on('Protsent', sample.ratioPercent, 1.7);
on('Ehitus jätkub', sample.breaksBuild, false);

const critical = D.readAudit({
    metadata: {
        vulnerabilities: {
            high: 0,
            critical: 1,
            total: 1
        },
        dependencies: {
            total: 10
        }
    }
});

on('Kriitiline peatab', critical.breaksBuild, true);

const auditPath = process.argv[2];

if (auditPath) {
    try {
        const json = readFileSync(auditPath, 'utf8')
            .replace(/^\uFEFF/, '');

        const report = JSON.parse(json);

        if (report.error) {
            throw new Error('npm audit tagastas vea');
        }

        const actual = D.readAudit(report);

        console.log('PÄRIS npm audit:');
        console.table(actual);

        on('Päris pakettide arv', actual.packages > 0, true);
        on('Päris nõrkuste arv', typeof actual.weaknesses, 'number');
        on('Päris ehituse otsus', actual.breaksBuild, actual.hard > 0);

    } catch (error) {
        console.log('Audit ei õnnestunud:', error.message);
        on('Päris audit', false, true);
    }
} else {
    console.log('Päris audit: JSON faili ei antud');
}

const clean = D.scrubForLog({
    userId: 'k1',
    password: 'demo-password',
    email: 'demo@example.com',

    request: {
        authorization: 'Bearer demo-token',
        path: '/api/orders'
    },

    items: [
        { apiKey: 'demo-key' }
    ]
});

console.log('Puhastatud logi:');

console.log(JSON.stringify(clean, null, 2));

on('Parool', clean.password, '[eemaldatud]');
on('E-post', clean.email, '[eemaldatud]');
on('Pesastatud', clean.request.authorization, '[eemaldatud]');
on('Massiiv', clean.items[0].apiKey, '[eemaldatud]');
on('Kasutaja ID', clean.userId, 'k1');
on('URL tee', clean.request.path, '/api/orders');

on(
    'Suurtäht',
    D.scrubForLog({ PASSWORD: 'x' }).PASSWORD,
    '[eemaldatud]'
);

on(
    'Alakriips',
    D.scrubForLog({ api_key: 'x' }).api_key,
    '[eemaldatud]'
);

on('Null', D.scrubForLog(null), {});

console.log('AI koodi ülevaatus:');
console.table(D.AI_REVIEW);

on('Kuus kontrolli', D.AI_REVIEW.length, 6);

const generatedCode = `
    el.innerHTML = value;
    exec(command);
    try { work(); } catch (error) {}
`;

const findings = D.reviewPoints(generatedCode);

console.log('AI kandidaadid:');
console.table(findings.candidates);
console.log(findings.inToken);

on('Kolm kandidaati', findings.candidateCount, 3);

on(
    'Ohutu näide',
    D.reviewPoints('el.textContent = value;').candidateCount,
    0
);

on(
    'Kandidaadid',
    findings.inToken.includes('KANDIDAADID'),
    true
);

finish();