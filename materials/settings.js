export function readSettings(env, required) {
    const missing = required.filter(
        key => !env[key]
    );

    if (missing.length > 0) {
        throw new Error(
            `Puuduvad seaded: ${missing.join(', ')} — käivitus katkeb`
        );
    }

    return Object.fromEntries(
        required.map(key => [
            key,
            env[key]
        ])
    );
}