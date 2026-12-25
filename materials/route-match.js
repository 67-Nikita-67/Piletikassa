export function match(pattern, route) {
    const m = pattern.split('/').filter(Boolean);
    const t = route.split('/').filter(Boolean);

    if (m.length !== t.length) {
        return null;
    }

    const params = {};

    for (let i = 0; i < m.length; i++) {
        if (m[i].startsWith(':')) {
            params[m[i].slice(1)] =
                decodeURIComponent(t[i]);
        } else if (m[i] !== t[i]) {
            return null;
        }
    }

    return params;
}