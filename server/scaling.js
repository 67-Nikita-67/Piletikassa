export const IN_MEMORY_STATE = {
    session: {
        symptom: 'juhuslik väljalogimine',
        fix: 'Redis või andmebaas'
    },

    cache: {
        symptom: 'vastus sõltub serverist',
        fix: 'jagatud Redis'
    },

    websocket: {
        symptom: 'A ei näe B teateid',
        fix: 'Redis Pub/Sub'
    },

    counter: {
        symptom: 'loendurid erinevad ja statistika on vale',
        fix: 'Redis INCR või andmebaas'
    },

    scheduled_job: {
        symptom: 'kaks kirja ühe ostu kohta',
        fix: 'jagatud tööjärjekord ja andmebaasi lukk'
    },

    uploaded_file: {
        symptom: '404 teises eksemplaris',
        fix: 'objektihoidla'
    }
};

export function findProblems(app) {
    return Object.entries(IN_MEMORY_STATE)
        .filter(([name]) => app[name] === 'in-memory')
        .map(([name, value]) => ({
            name,
            ...value
        }));
}

export const STORES = {
    redis: {
        pros: 'kiire, TTL ja Pub/Sub',
        cons: 'lisateenus, mis võib maas olla'
    },

    database: {
        pros: 'püsivad andmed ja tehingud',
        cons: 'koormus iga päringuga'
    },

    object_store: {
        pros: 'kõik eksemplarid näevad SAMA faili',
        cons: 'kirjutamisel saadetakse terve objekt'
    }
};