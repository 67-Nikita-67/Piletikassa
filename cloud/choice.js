import {
    MIN_READS_PER_QUERY
} from '../materials/cost-table.js';

export { COST } from '../materials/cost-table.js';

export function readCost({
    docCount,
    timesPerDay,
    pricePerMillion = 0.36,
    days = 30
}) {
    if (
        !Number.isInteger(docCount)
        || docCount < 0
        || !Number.isInteger(timesPerDay)
        || timesPerDay < 0
        || !Number.isFinite(pricePerMillion)
        || pricePerMillion < 0
        || !Number.isInteger(days)
        || days < 1
    ) {
        throw new RangeError('Vigased arvutuse andmed');
    }

    const perQuery = Math.max(
        MIN_READS_PER_QUERY,
        docCount
    );

    const perDay = perQuery * timesPerDay;

    const perMonth = perDay * days;

    const eurPerMonth = Number(
        ((perMonth / 1000000) * pricePerMillion).toFixed(2)
    );

    return {
        perQuery,
        perDay,
        perMonth,
        pricePerMillion,
        eurPerMonth
    };
}

export function cheaperChoice({
    docCount,
    timesPerDay
}) {
    const aggregation = readCost({
        docCount,
        timesPerDay
    });

    const counter = readCost({
        docCount: 1,
        timesPerDay
    });

    const factor = counter.perMonth > 0
        ? aggregation.perMonth / counter.perMonth
        : 1;

    return {
        aggregation: aggregation.perMonth,

        counterInDoc: counter.perMonth,

        diff: aggregation.perMonth - counter.perMonth,

        factor,

        aggregationCost: aggregation.eurPerMonth,

        counterCost: counter.eurPerMonth,

        advice: factor >= 10 && aggregation.perDay > 50000
            ? 'counter in document'
            : 'either fits'
    };
}

export const BUDGET = {
    does: 'Saadab eelarve hoiatuse',

    doesNotDo: 'Hoiatus ei peata teenust',

    realLimit:
        'Arvelduse automaatne väljalülitamine vajab eraldi lahendust'
};

export function needsBudget(plan) {
    const value = String(plan).toLowerCase();

    if (value === 'spark') {
        return {
            needs: false,

            reason: 'Teenuse kasutus on piiratud tasuta plaani kvoodi järgi'
        };
    }

    if (value === 'blaze') {
        return {
            needs: true,

            reason: 'Tasutakse tegeliku kasutuse põhjal'
        };
    }

    throw new RangeError('Tundmatu plaan');
}

export const FITS = [
    'Väike meeskond soovib kiiresti rakendust luua',

    'Rakendus kasutab reaalajas andmeid',

    'Rakendus vajab autentimist ja failide hoidlat',

    'Andmed sobivad dokumendimudelisse',

    'Rakendus ei vaja keerulist relatsioonilist aruandlust'
];

export const BAD_FOR = [
    'Keeruline JOIN päringute ja aruandlusvajadusega süsteem',

    'Süsteem peab olema täielikult ise majutatud',

    'Vajatakse kindlat kuukulu ilma kasutuspõhise riskita',

    'Rakendus sõltub väga paljudest dokumentide lugemistest',

    'Vajatakse lihtsat üleminekut teisele platvormile'
];

export const LOCK = {
    securityRules: 'Firebase turvareeglid EI PORTEERU otse',

    listeners: 'Reaalaja kuulajad tuleb uuesti ehitada',

    auth: 'Paroolidest saab üle viia RÄSID, mitte algseid paroole'
};

export function lockLevel({
    usesRules = false,
    usesListeners = false,
    usesAuth = false
} = {}) {
    const points = [
        usesRules,
        usesListeners,
        usesAuth
    ].filter(Boolean).length;

    return {
        points,

        level: [
            'low',
            'medium',
            'high',
            'very high'
        ][points]
    };
}

export const COMPARISON = {
    model: {
        firebase: 'Dokumendipõhine NoSQL',

        supabase: 'PostgreSQL relatsiooniline andmebaas'
    },

    queries: {
        firebase: 'Firestore päringud, ei JOIN',

        supabase: 'SQL, JOIN ja GROUP BY'
    },

    rules: {
        firebase: 'Security Rules',

        supabase: 'RLS – Row Level Security'
    },

    auth: {
        firebase: 'Firebase Authentication',

        supabase: 'Supabase Auth'
    },

    realtime: {
        firebase: 'onSnapshot kuulajad',

        supabase: 'Realtime andmebaasi muutused'
    },

    hosting: {
        firebase: 'Hallatud platvorm',

        supabase: 'Hallatud või ise majutatud platvorm'
    }
};

export function suitableBaaS({
    needsSelfHosting = false,
    needsReports = false,
    needsRealtime = false
} = {}) {
    if (needsSelfHosting || needsReports) {
        return 'Supabase';
    }

    if (needsRealtime) {
        return 'Firebase';
    }

    return 'either fits';
}

export const EXIT_PATH = [
    'Andmete eksport ja teisendamine',

    'Kasutajate ning autentimisandmete migratsioon',

    'Turvareeglite ümberkirjutamine',

    'Reaalaja kuulajate asendamine',

    'Rakenduse KOOD tuleb kohandada'
];