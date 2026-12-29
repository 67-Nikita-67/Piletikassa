import {
    onDocumentCreated
} from 'firebase-functions/v2/firestore';

import {
    initializeApp,
    getApps
} from 'firebase-admin/app';

import { getFirestore } from 'firebase-admin/firestore';

import { makeTrigger } from '../cloud/functions.js';

function connect() {
    if (!process.env.FIRESTORE_EMULATOR_HOST) {
        throw new Error('Only local emulator is supported');
    }

    const app = getApps()[0] ?? initializeApp({
        projectId: 'demo-piletikassa'
    });

    return getFirestore(app);
}

const handleOrder = makeTrigger({
    connect,
    listens: 'orders',
    writes: 'events'
});

export const orderCreated = onDocumentCreated(
    'orders/{orderId}',

    async event => {
        if (!event.data) {
            return;
        }

        await handleOrder({
            eventId: event.id,
            data: event.data.data()
        });
    }
);