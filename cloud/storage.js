import {
    ref,
    uploadBytes,
    getDownloadURL
} from 'firebase/storage';

import {
    storageRules
} from '../materials/storage-base.js';

export {
    cacheHeader
} from '../materials/cache-header.js';

export {
    SPA_REWRITE
} from '../materials/spa-rewrite.js';

const EVENT_IMAGE_RULES = `
    function organizer(eventId) {
        return request.auth != null
            && firestore.get(
                /databases/(default)/documents/events/$(eventId)
            ).data.organizerId == request.auth.uid;
    }

    match /events/{eventId}/{file} {

        allow read: if organizer(eventId);

        allow create, update:
            if organizer(eventId) && isImage();

        allow delete: if organizer(eventId);
    }
`;

export const STORAGE_RULES = storageRules(EVENT_IMAGE_RULES);

export const TWO_STEPS = [
    'ENNE üleslaadimist kontrollib reegel suurust ja tüüpi',
    'Pärast üleslaadimist kontrollib päästik PÄRAST tegelikku failisisu'
];

export const CONTENT_TYPE_WARNING =
    'contentType tuleb kliendilt ja ei tõesta faili tegelikku sisu';

export const LINK_KIND = {
    firebase: 'getDownloadURL koos tokeniga',
    expires: 'EI AEGU automaatselt',
    signed: 'Allkirjastatud URL aegub määratud ajal',
    badFor: 'Piletid, arved ja muud privaatsed failid'
};

export function pickLinkKind({ isPublic, mustExpire }) {
    return isPublic && !mustExpire
        ? 'getDownloadURL'
        : 'server signed URL';
}

function safeSegment(value) {
    const text = String(value);

    if (!/^[a-zA-Z0-9_-]+$/.test(text)) {
        throw new Error('Vigane tee osa');
    }

    return text;
}

export const PATHS = {
    eventImage(eventId, name) {
        return `events/${eventId}/${name}`;
    },

    userFile(uid, name) {
        return `users/${uid}/${name}`;
    }
};

export function fromExtension(name) {
    const match = /\.([a-z0-9]+)$/i.exec(String(name));

    const extension = match?.[1].toLowerCase();

    return ['png', 'jpg', 'jpeg', 'webp'].includes(extension)
        ? extension
        : 'bin';
}

export function safePath(uid, name, random = crypto.randomUUID()) {
    const extension = fromExtension(name);

    return {
        path: PATHS.userFile(
            safeSegment(uid),
            `${safeSegment(random)}.${extension}`
        ),

        metadata: {
            customMetadata: {
                originalName: String(name)
            }
        }
    };
}

export async function uploadEventImage(storage, {
    eventId,
    content,
    name,
    type,
    random = crypto.randomUUID()
}) {
    const extension = fromExtension(name);

    const path = PATHS.eventImage(
        safeSegment(eventId),
        `${safeSegment(random)}.${extension}`
    );

    const metadata = {
        customMetadata: {
            originalName: String(name)
        }
    };

    if (type !== undefined) {
        metadata.contentType = type;
    }

    const result = await uploadBytes(
        ref(storage, path),
        content,
        metadata
    );

    return {
        path,
        type: result.metadata.contentType,
        link: await getDownloadURL(result.ref)
    };
}

export const HOSTING = {
    gets: [
        'HTTPS',
        'CDN',
        'Staatilised failid',
        'Versioonide haldamine'
    ],

    cannotDo: [
        'Püsiv Node.js server',
        'WebSocket server',
        'Töötamine privaatse Admin SDK võtmega brauseris'
    ]
};

export const DEPLOY = {
    publish: 'firebase deploy --only hosting',

    preview: 'firebase hosting:channel:deploy preview',

    back: 'firebase hosting:clone SITE_ID:VERSION_ID SITE_ID:live'
};