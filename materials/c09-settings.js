export function readSettings(env = process.env) {
    const required = [
        'DB_HOST',
        'DB_USER',
        'DB_PASSWORD',
        'DB_NAME'
    ];

    const missing = required.filter(name => !env[name]);

    if (missing.length) {
        throw new Error(
            'Puuduvad keskkonnamuutujad: ' + missing.join(', ')
        );
    }

    return {
        host: env.DB_HOST,
        port: Number(env.DB_PORT ?? 3306),
        user: env.DB_USER,
        password: env.DB_PASSWORD,
        database: env.DB_NAME
    };
}