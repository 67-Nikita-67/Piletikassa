export function cacheHeader(fileName) {
    if (/\.html$/i.test(fileName)) {
        return 'no-cache';
    }

    if (/\.[0-9a-f]{8,}\.(js|css|png|jpg|webp|woff2)$/i.test(fileName)) {
        return 'public, max-age=31536000, immutable';
    }

    return 'public, max-age=3600';
}