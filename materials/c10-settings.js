import { MongoClient } from "mongodb";

export function readSettings(env = process.env) {
    const missing = ["MONGO_URL", "MONGO_DB"]
        .filter(name => !env[name]);

    if (missing.length) {
        throw new Error(
            "Puuduvad keskkonnamuutujad: " +
            missing.join(", ")
        );
    }

    return {
        url: env.MONGO_URL,
        db: env.MONGO_DB
    };
}

export function makeClient(settings, { size = 10 } = {}) {
    return new MongoClient(settings.url, {
        maxPoolSize: size,
        serverSelectionTimeoutMS: 3000
    });
}
