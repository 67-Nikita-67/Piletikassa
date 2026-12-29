import * as C from '../cloud/choice.js';

import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

console.log('Firebase hinnatabel:');
console.table(C.COST);

on('Hinnakirja read', Object.keys(C.COST).length, 7);

const fifty = C.readCost({
    docCount: 50,
    timesPerDay: 1000,
    pricePerMillion: 0.36
});

console.log('50 dokumenti, 1000 päringut päevas:');
console.table(fifty);

on('Päevas', fifty.perDay, 50000);
on('Kuus', fifty.perMonth, 1500000);
on('Hind', fifty.eurPerMonth, 0.54);

const empty = C.readCost({
    docCount: 0,
    timesPerDay: 1000
});

console.log('Tühi päring:');
console.table(empty);

on('Üks lugemine', empty.perQuery, 1);
on('Tühjad päringud', empty.perDay, 1000);

const comparison = C.cheaperChoice({
    docCount: 100,
    timesPerDay: 1000
});

console.log('Andmemudelite võrdlus:');
console.table(comparison);

on('Sada dokumenti', comparison.aggregation, 3000000);

on('Üks dokument', comparison.counterInDoc, 30000);

on('Lugemiste vahe', comparison.factor, 100);

on('Soovitus', comparison.advice, 'counter in document');

on('Väike kasutus', C.cheaperChoice({
    docCount: 2,
    timesPerDay: 10
}).advice, 'either fits');

console.log('Eelarve:');
console.table(C.BUDGET);

console.table({
    Spark: C.needsBudget('Spark'),
    Blaze: C.needsBudget('Blaze')
});

on('Spark', C.needsBudget('Spark').needs, false);
on('Blaze', C.needsBudget('Blaze').needs, true);

on(
    'Hoiatus ei peata',
    C.BUDGET.doesNotDo.includes('ei peata'),
    true
);

console.log('Tarnijalukk:');

const locks = [
    C.lockLevel({}),

    C.lockLevel({
        usesRules: true
    }),

    C.lockLevel({
        usesRules: true,
        usesListeners: true
    }),

    C.lockLevel({
        usesRules: true,
        usesListeners: true,
        usesAuth: true
    })
];

console.table(locks);

on('Null omadust', locks[0].level, 'low');

on('Üks omadus', locks[1].level, 'medium');

on('Kaks omadust', locks[2].level, 'high');

on('Kolm omadust', locks[3].level, 'very high');

on('Maksimum', locks[3].points, 3);

on('Luku põhjused', Object.keys(C.LOCK).length, 3);

console.log('Firebase sobib:');
console.table(C.FITS);

console.log('Firebase ei sobi:');
console.table(C.BAD_FOR);

on('Sobivad juhud', C.FITS.length, 5);

on('Mittesobivad juhud', C.BAD_FOR.length, 5);

console.log('Firebase vs Supabase:');
console.table(C.COMPARISON);

on('Kuus võrdlust', Object.keys(C.COMPARISON).length, 6);

on(
    'Relatsiooniline',
    C.COMPARISON.model.supabase.includes('relatsiooniline'),
    true
);

on(
    'JOIN',
    C.COMPARISON.queries.supabase.includes('JOIN'),
    true
);

on(
    'RLS',
    C.COMPARISON.rules.supabase.includes('RLS'),
    true
);

const choices = {
    selfHosting: C.suitableBaaS({
        needsSelfHosting: true
    }),

    reports: C.suitableBaaS({
        needsReports: true
    }),

    realtime: C.suitableBaaS({
        needsRealtime: true
    }),

    neutral: C.suitableBaaS({})
};

console.log('Platvormi valik:');
console.table(choices);

on('Ise majutatud', choices.selfHosting, 'Supabase');

on('Aruanded', choices.reports, 'Supabase');

on('Reaalaeg', choices.realtime, 'Firebase');

on('Mõlemad', choices.neutral, 'either fits');

console.log('Väljumistee:');
console.table(C.EXIT_PATH);

on('Viis sammu', C.EXIT_PATH.length, 5);

on('Andmete eksport',
    C.EXIT_PATH[0].includes('eksport'),
    true);

on('Koodi muutmine',
    C.EXIT_PATH[4].includes('KOOD'),
    true);

finish();