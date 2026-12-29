export const SDK = {
    client: {
        bundle: 'firebase',
        where: 'Brauseris kasutaja nimel',
        limits: 'Firestore TURVAREEGLID',
        key: 'apiKey on AVALIK',
        ifLeaked: 'Turvareeglid kehtivad edasi'
    },

    admin: {
        bundle: 'firebase-admin',
        where: 'Serveris teenusekonto nimel',
        limits: 'Firestore reeglid ei piira Admin SDK-d',
        key: 'Teenusekonto võti on SALADUS',
        ifLeaked: 'Teenusekonto õigused võivad lekkida'
    }
};

export const ADMIN_RULE =
    'Admin SDK kasutamisel kontrolli ISE kasutaja õigusi';
    