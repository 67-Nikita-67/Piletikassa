export function recoveryDrill({
    daysSinceLastDrill,
    measuredRtoMin,
    allowedRtoMin,
    backupAgeHours
}) {
    const findings = [];

    if (daysSinceLastDrill > 90) {
        findings.push(
            'Proovimata varukoopia EI OLE varukoopia'
        );
    }

    if (measuredRtoMin > allowedRtoMin) {
        findings.push(
            `${measuredRtoMin} min > lubatud ${allowedRtoMin} min`
        );
    }

    if (backupAgeHours > 24) {
        findings.push(
            'Varukoopia on liiga vana'
        );
    }

    return {
        ok: findings.length === 0,
        findings
    };
}

export const PATH = [
    {
        step: 'DNS ja TLS',
        lecture: 'C04 ja C15',
        ms: 60
    },
    {
        step: 'Pöördproxy',
        lecture: 'C15',
        ms: 10
    },
    {
        step: 'Marsruut',
        lecture: 'C06 ja C07',
        ms: 5
    },
    {
        step: 'Õiguste kontroll',
        lecture: 'C11',
        ms: 10
    },
    {
        step: 'Valideerimine',
        lecture: 'C12',
        ms: 5
    },
    {
        step: 'Andmebaas',
        lecture: 'C09 ja C10',
        ms: 40
    },
    {
        step: 'Vastus',
        lecture: 'C04 ja C07',
        ms: 10
    },
    {
        step: 'Renderdamine',
        lecture: 'C02 ja C03',
        ms: 60
    }
];

export function budget() {
    const total = PATH.reduce(
        (sum, row) => sum + row.ms,
        0
    );

    const largest = PATH.reduce(
        (a, b) => a.ms >= b.ms ? a : b
    );

    return {
        steps: PATH.length,
        total,
        largest: largest.step,
        largestMs: largest.ms
    };
}

export function fitsBudget(parts, allowedMs) {
    const entries = Object.entries(parts);

    const total = entries.reduce(
        (sum, [, ms]) => sum + ms,
        0
    );

    const largest = entries.sort(
        (a, b) => b[1] - a[1]
    )[0];

    const fits = total <= allowedMs;

    return {
        total,
        allowedMs,
        fits,
        placeToFix: fits ? null : largest[0],
        placeMs: fits ? null : largest[1]
    };
}

export const FURTHER = {
    microservices: {
        solves: 'Teenuste eraldi arendamine ja skaleerimine',
        price: 'Võrgutõrked ja Ex3 töökindluse probleemid'
    },

    orm: {
        solves: 'Lihtsam andmebaasi kasutamine',
        price: 'Peidetud päringud ja N+1 probleem'
    },

    iac: {
        solves: 'Korratav infrastruktuur',
        price: 'Konfiguratsiooni hooldamine'
    },

    kubernetes: {
        solves: 'Paljude konteinerite haldamine',
        price: 'Keeruline seadistus ja hooldus'
    },

    queue: {
        solves: 'Asünkroonne töö ja koormuse jagamine',
        price: 'Korduvad sõnumid ja lisateenus'
    }
};

export function needsTool({
    tool,
    problem = ''
}) {
    if (!FURTHER[tool]) {
        throw new RangeError('Tundmatu tööriist');
    }

    const description = problem.trim().toLowerCase();

    const noProblem =
        description === '' ||
        description.includes('ei ole probleemi');

    return {
        advice: noProblem ? 'not yet' : 'consider',
        ...FURTHER[tool]
    };
}

export const LAST_SENTENCE =
    'Kõige parem arhitektuur on see, millest sa kell kolm öösel aru saad.';