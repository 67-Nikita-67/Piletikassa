export const LAYERS = {
    unit: {
        gives: 'kus VIGA ON',
        not_given: 'kas osad töötavad koos',
        cost: 'väike'
    },

    integration: {
        gives: 'kas osade vaheline leping töötab',
        not_given: 'kogu kasutajakogemus',
        cost: 'keskmine'
    },

    manual: {
        gives: 'kasutaja tegelik kogemus',
        not_given: 'automaatset kordust',
        cost: 'suur'
    }
};

export const COVERAGE_TRAP =
    'Rida jooksis läbi != rida on kontrollitud';

export const CASES = [
    'normal',
    'boundary',
    'out of range',
    'wrong type'
];

/**
 * @param {{
 *   name: string,
 *   limits?: {
 *     min?: number,
 *     max?: number
 *   }
 * }} options
 */

export function casesFor({
    name,
    limits = {}
}) {
    const min = limits.min;
    const max = limits.max;

    const normal = min !== undefined && max !== undefined
        ? (min + max) / 2
        : min ?? max ?? 10;
    /** @type {{name: string, kind: string, input: string | number, expected: boolean}[]} */

    const cases = [
        {
            name,
            kind: 'normal',
            input: normal,
            expected: true
        },
        {
            name,
            kind: 'wrong type',
            input: 'abc',
            expected: false
        }
    ];

    if (min !== undefined) {
        cases.push({
            name,
            kind: 'boundary',
            input: min,
            expected: true
        });

        cases.push({
            name,
            kind: 'out of range',
            input: min - 1,
            expected: false
        });
    }

    if (max !== undefined) {
        cases.push({
            name,
            kind: 'boundary',
            input: max,
            expected: true
        });

        cases.push({
            name,
            kind: 'out of range',
            input: max + 1,
            expected: false
        });
    }

    return cases;
}

export function injectAndCheck({
    run,
    injectDefect,
    restore
}) {
    if (!run().ok) {
        return {
            ok: false,
            reason: 'Test oli katki juba enne süsti'
        };
    }

    try {
        injectDefect();

        let detected;

        try {
            detected = !run().ok;
        } catch {
            detected = true;
        }

        return {
            ok: detected,

            reason: detected
                ? 'Test nägi defekti'
                : 'Test EI NÄINUD DEFEKTI'
        };
    } finally {
        restore();
    }
}

export const TOOLS = {
    formatter: {
        decides: 'Koodi välimus ja vormistus',
        debatable: true
    },

    linter: {
        decides: 'Võimalikud vead ja halvad mustrid',
        debatable: false
    },

    typeCheck: {
        decides: 'Kas väärtus saab siin olla',
        debatable: false
    }
};

export function isNeeded({ pick, whatFor }) {
    if (whatFor === 'required by law') {
        return {
            needed: true,
            reason: `${pick}: nõutud õigusliku kohustuse täitmiseks`
        };
    }

    if (whatFor === 'payment' &&
        ['name', 'amount', 'orderId'].includes(pick)) {
        return {
            needed: true,
            reason: `${pick}: vajalik makse töötlemiseks`
        };
    }

    return {
        needed: false,
        reason: `${pick}: eesmärgi jaoks ei ole vajadus tõendatud`
    };
}

// Õppetöö jaoks valitud säilitamise reeglid.
export const DEADLINES = {
    order_record: '7 aastat',
    session_log: '90 päeva',
    web_server_log: '30 päeva',
    security_incident_log: '1 aasta',
    expired_reset_token: '10 minutit'
};

export function expired(entries, { now, deadlineMs }) {
    return entries.filter(
        entry => now - entry.created >= deadlineMs
    );
}