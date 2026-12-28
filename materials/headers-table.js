export const HEADERS = {
    'Content-Security-Policy':
        'Piirab ressursside laadimist ja skriptide käivitamist',

    'Strict-Transport-Security':
        'Nõuab HTTPS ühendust',

    'X-Content-Type-Options':
        'Keelab sisutüübi äraarvamise',

    'Referrer-Policy':
        'Piirab aadressi edastamist teistele saitidele',

    'Permissions-Policy':
        'Piirab kaamera, mikrofoni ja asukoha kasutamist',

    'X-Frame-Options':
        'Kaitseb lehe võõrasse raami paigutamise eest'
};

export const REMOVE = [
    'X-Powered-By',
    'Server'
];