export const KEY = "piletikassa:draft";

export const VERSION = 2;

export function read(storage) {
    try {
        const store =
            storage ?? globalThis.localStorage;

        const raw = store.getItem(KEY);

        if (raw === null) {
            return null;
        }

        const record = JSON.parse(raw);

        if (
            !record ||
            record.version !== VERSION ||
            !record.data ||
            typeof record.data !== "object"
        ) {
            store.removeItem(KEY);

            return null;
        }

        return record.data;

    } catch {
        return null;
    }
}

export function save(data, storage) {
    try {
        const store =
            storage ?? globalThis.localStorage;

        const record = {
            version: VERSION,
            data
        };

        store.setItem(
            KEY,
            JSON.stringify(record)
        );

        return true;

    } catch {
        return false;
    }
}

export function remove(storage) {
    try {
        const store =
            storage ?? globalThis.localStorage;

        store.removeItem(KEY);

        return true;

    } catch {
        return false;
    }
}