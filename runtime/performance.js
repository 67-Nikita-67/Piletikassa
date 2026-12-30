export const COMPRESSIBLE = [
    'application/json',
    'application/javascript',
    'text/html',
    'text/css',
    'text/plain',
    'image/svg+xml'
];

export function shouldCompress(type, bytes) {
    const contentType = type
        .split(';')[0]
        .trim()
        .toLowerCase();

    if (!COMPRESSIBLE.includes(contentType)) {
        return {
            compress: false,
            reason: 'juba pakitud vorming'
        };
    }

    if (bytes < 1024) {
        return {
            compress: false,
            reason: 'liiga väike vastus'
        };
    }

    return {
        compress: true,
        reason: 'tekstiline sisu'
    };
}

export const INVALIDATE = {
    hash_in_name: {
        takesEffect: 'KOHE',
        example: 'app.a123bc.js'
    },

    purge: {
        takesEffect: 'minutites',
        example: 'CDN vahemälu puhastus'
    }
};

export function pickStrategy({ assetKind }) {
    if (['js', 'css', 'image'].includes(assetKind)) {
        return 'hash in name';
    }

    return 'short lifetime + validation';
}

export function requestsToServer({
    requests,
    hitRate
}) {
    if (hitRate < 0 || hitRate > 1) {
        throw new RangeError('Vigane hit rate');
    }

    const toServer = Math.round(requests * (1 - hitRate));

    return {
        toServer,
        savedRequests: requests - toServer
    };
}

export const CDN_TRAP =
    'CDN võib sobiva vahemälureegli korral salvestada ka katkise vastuse';