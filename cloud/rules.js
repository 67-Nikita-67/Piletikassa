import { onSnapshot } from 'firebase/firestore';

import {
    ticketsRules
} from '../materials/rules-base.js';

import {
    makeOrderStore,
    myOrdersQuery
} from '../materials/data-layer-base.js';

export {
    TWO_RESOURCE,
    RULE_DOES_NOT_FILTER
} from '../materials/rules-facts.js';

export const ALL_ALLOWED = `
rules_version = '2';

service cloud.firestore {
    match /databases/{db}/documents {
        match /{allPaths=**} {
            allow read, write: if true;
        }
    }
}
`;

export const ONLY_SIGNED_IN = `
rules_version = '2';

service cloud.firestore {
    match /databases/{db}/documents {
        match /{allPaths=**} {
            allow read, write: if request.auth != null;
        }
    }
}
`;

const EVENT_RULES = `
    match /events/{id} {

        allow read: if true;

        allow create:
            if owner(request.resource.data.organizerId);

        allow update:
            if (owner(resource.data.organizerId) || isAdmin())
            && request.resource.data.organizerId
                == resource.data.organizerId;

        allow delete:
            if owner(resource.data.organizerId) || isAdmin();

        match /seats/{seatId} {

            allow read: if true;

            allow write:
                if isAdmin()
                || owner(
                    get(
                        /databases/$(db)/documents/events/$(id)
                    ).data.organizerId
                );
        }
    }
`;

export const TICKETS = ticketsRules(EVENT_RULES);

export function queryMatchesRule({
    collectionName,
    filters = [],
    userId
}) {
    if (collectionName !== 'orders') {
        return {
            ok: false,
            reason: 'Tundmatu päring'
        };
    }

    const hasOwner = Boolean(userId) && filters.some(row =>
        row.field === 'userId'
        && row.op === '=='
        && row.value === userId
    );

    return {
        ok: hasOwner,
        reason: hasOwner
            ? 'Oma ostud'
            : 'Omaniku filter puudub'
    };
}

export function testCases({
    path,
    ownerUid,
    foreignUid
}) {
    return [
        {
            path,
            uid: ownerUid,
            method: 'read',
            expected: 'ALLOWED'
        },
        {
            path,
            uid: ownerUid,
            method: 'write',
            expected: 'ALLOWED'
        },
        {
            path,
            uid: foreignUid,
            method: 'write',
            expected: 'DENIED'
        },
        {
            path,
            uid: 'anonymous-demo',
            method: 'write',
            expected: 'DENIED'
        },
        {
            path,
            uid: null,
            method: 'read',
            expected: 'DENIED'
        }
    ];
}

export function uncoveredBlocks(rules, touched) {
    const stack = [];
    const blocks = new Set();

    const tokens = String(rules).matchAll(
        /match\s+(\/[^\s]+)\s*\{|[{}]/g
    );

    for (const token of tokens) {
        if (token[1]) {
            const parent = stack.at(-1) ?? '';
            const part = token[1];

            if (part.startsWith('/databases/')) {
                stack.push('');
                continue;
            }

            const path = parent + part;

            blocks.add(path);
            stack.push(path);

        } else if (token[0] === '{') {
            stack.push(stack.at(-1) ?? '');

        } else {
            stack.pop();
        }
    }

    function matches(pattern, value) {
        const a = pattern.split('/');
        const b = value.split('/');

        return a.length === b.length
            && a.every((part, i) =>
                /^\{[^}]+\}$/.test(part)
                || part === b[i]
            );
    }

    return [...blocks].filter(
        block => !touched.some(path => matches(block, path))
    );
}

export function makeDataLayer(db, { userId }) {
    const store = makeOrderStore(db, { userId });

    return {
        ...store,

        listenMyOrders(callback) {
            const query = myOrdersQuery(db, userId);

            return onSnapshot(
                query,

                snapshot => {
                    callback({
                        all: snapshot.docs.map(item => ({
                            ...item.data(),
                            id: item.id
                        })),

                        changeCount: snapshot.docChanges().length,

                        fromCache: snapshot.metadata.fromCache,

                        err: null
                    });
                },

                error => {
                    callback({
                        all: [],
                        changeCount: 0,
                        fromCache: false,
                        err: error.code
                    });
                }
            );
        }
    };
}

export const LISTENER_COST =
    'Esimene teade loeb kõik dokumendid; järgmised kannavad muutusi';