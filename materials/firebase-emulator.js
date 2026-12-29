import { randomUUID } from 'node:crypto';

import {
    initializeApp as initializeClient,
    deleteApp as deleteClient
} from 'firebase/app';

import {
    getAuth,
    connectAuthEmulator,
    signInWithCustomToken
} from 'firebase/auth';

import {
    getFirestore,
    connectFirestoreEmulator
} from 'firebase/firestore';

import {
    getStorage,
    connectStorageEmulator
} from 'firebase/storage';

import {
    initializeApp as initializeAdmin,
    deleteApp as deleteAdmin
} from 'firebase-admin/app';

import {
    getAuth as getAdminAuth
} from 'firebase-admin/auth';

import {
    getFirestore as getAdminDb
} from 'firebase-admin/firestore';

export const PROJECT = 'demo-piletikassa';

export const AUTH_HOST = '127.0.0.1:9099';
export const FS_HOST = '127.0.0.1:8085';
export const STORAGE_HOST = '127.0.0.1:9199';

process.env.FIREBASE_AUTH_EMULATOR_HOST = AUTH_HOST;
process.env.FIRESTORE_EMULATOR_HOST = FS_HOST;
process.env.FIREBASE_STORAGE_EMULATOR_HOST = STORAGE_HOST;
process.env.GCLOUD_PROJECT = PROJECT;

const clients = [];
const admins = [];

export function makeAdmin() {
    const app = initializeAdmin({
        projectId: PROJECT,
        storageBucket: `${PROJECT}.appspot.com`
    }, `admin-${randomUUID()}`);

    admins.push(app);

    return {
        app,
        auth: getAdminAuth(app),
        db: getAdminDb(app)
    };
}

export function makeClient() {
    const app = initializeClient({
        projectId: PROJECT,
        apiKey: 'demo-api-key',
        storageBucket: `${PROJECT}.appspot.com`
    }, `client-${randomUUID()}`);

    const auth = getAuth(app);
    const db = getFirestore(app);
    const storage = getStorage(app);

    connectAuthEmulator(
        auth,
        `http://${AUTH_HOST}`,
        { disableWarnings: true }
    );

    connectFirestoreEmulator(db, '127.0.0.1', 8085);

    connectStorageEmulator(storage, '127.0.0.1', 9199);

    clients.push(app);

    return { app, auth, db, storage };
}

export async function makeSignedClient(admin, uid) {
    const client = makeClient();

    const token = await admin.auth.createCustomToken(uid);

    await signInWithCustomToken(client.auth, token);

    return client;
}

async function request(url, options) {
    const result = await fetch(url, {
        ...options,
        signal: AbortSignal.timeout(15000)
    });

    if (!result.ok) {
        throw new Error(
            `Emulator: HTTP ${result.status} ${await result.text()}`
        );
    }

    return result;
}

export async function clearAll() {
    await request(
        `http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`,
        { method: 'DELETE' }
    );

    await request(
        `http://${AUTH_HOST}/emulator/v1/projects/${PROJECT}/accounts`,
        { method: 'DELETE' }
    );
}

export async function setRules(content) {
    await request(
        `http://${FS_HOST}/emulator/v1/projects/${PROJECT}:securityRules`,
        {
            method: 'PUT',
            headers: {
                'content-type': 'application/json'
            },
            body: JSON.stringify({
                rules: {
                    files: [
                        { name: 'firestore.rules', content }
                    ]
                }
            })
        }
    );
}

export async function setStorageRules(content) {
    await request(
        `http://${STORAGE_HOST}/internal/setRules`,
        {
            method: 'PUT',
            headers: {
                'content-type': 'application/json'
            },
            body: JSON.stringify({
                rules: {
                    files: [
                        { name: 'storage.rules', content }
                    ]
                }
            })
        }
    );
}

export async function outcome(action) {
    try {
        await action();
        return 'ALLOWED';
    } catch (error) {
        if ([
            'permission-denied',
            'storage/unauthorized'
        ].includes(error.code)) {
            return 'DENIED';
        }

        throw error;
    }
}

export async function closeAll() {
    for (const app of clients.splice(0)) {
        await deleteClient(app);
    }

    for (const app of admins.splice(0)) {
        await deleteAdmin(app);
    }
}