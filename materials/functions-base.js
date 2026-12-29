export const COUNTER = {
    wrong: 'Loe ja kirjuta tagasi: paralleelsed kutsed kaotavad muutusi',
    correct: 'FieldValue.increment on atomaarne'
};

export const CONNECTION_PLACE = {
    wrong: 'Ühendus luuakse mooduli tipus',

    correct:
        'Ühendus hoitakse mooduli muutujas ja luuakse laisalt'
};

export const BLAZE = {
    claim: 'pangakaart',

    free_quota: 'Õppematerjali tasuta kutsete kvoot',

    risk: 'Lõputu tsükkel suurendab kutsete arvu',

    guard: 'Päästik ei kirjuta enda kuulatavasse kollektsiooni'
};

export const EMULATORS = {
    auth: 9099,
    firestore: 8085,
    storage: 9199,
    functions: 5001,
    hosting: 5000,
    ui: 4000
};

export const KNOWN_DIFFERS = [
    'Komposiitindeksid: emulaator ei nõua neid samamoodi nagu tootmine',

    'Kvoodid ja hinnad: kohalik emulaator ei esita pilvearvet'
];

export function servicesFor({
    publicDir = 'public',
    functionsDir = 'functions'
} = {}) {
    return {
        firestore: {
            rules: 'firestore.rules'
        },

        storage: {
            rules: 'storage.rules'
        },

        functions: [
            { source: functionsDir }
        ],

        hosting: {
            public: publicDir
        }
    };
}