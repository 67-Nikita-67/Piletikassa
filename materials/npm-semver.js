export function versionRange(deps, version) {
    const [a, b, c] = version.split('.').map(Number);

    const m = /^([\^~]?)(\d+)\.(\d+)\.(\d+)$/.exec(deps);

    if (!m) {
        throw new RangeError('Tundmatu nõue: ' + deps);
    }

    const [, kind, x, y, z] = m;

    const [X, Y, Z] = [
        Number(x),
        Number(y),
        Number(z)
    ];

    if (kind === '^' && X > 0) {
        return a === X &&
            (b > Y || (b === Y && c >= Z));
    }

    if (kind === '^' && Y > 0) {
        return a === 0 && b === Y && c >= Z;
    }

    if (kind === '^') {
        return a === 0 && b === 0 && c === Z;
    }

    if (kind === '~') {
        return a === X && b === Y && c >= Z;
    }

    return a === X && b === Y && c === Z;
}