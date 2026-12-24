
export class FakeResponse {
    constructor(
        body,
        {
            status = 200,
            source = "network"
        } = {}
    ) {
        this._body = body;
        this.status = status;
        this.ok = status >= 200 && status < 300;
        this.source = source;
    }

    clone() {
        return new FakeResponse(this._body, {
            status: this.status,
            source: this.source
        });
    }

    async text() {
        return String(this._body);
    }

    async json() {
        return this._body;
    }
}

export class FakeCache {
    constructor() {
        this.map = new Map();
    }

    _v(request) {
        return typeof request === "string"
            ? request
            : request.url;
    }

    async match(request) {
        const value = this.map.get(
            this._v(request)
        );

        return value ? value.clone() : undefined;
    }

    async put(request, value) {
        this.map.set(
            this._v(request),
            value
        );
    }

    async addAll(rows) {
        for (const row of rows) {
            this.map.set(
                row,
                new FakeResponse("kest:" + row)
            );
        }
    }

    async delete(request) {
        return this.map.delete(
            this._v(request)
        );
    }

    get size() {
        return this.map.size;
    }
}

export function setupEnv() {
    const stores = new Map();
    const events = {};

    const self_ = {
        addEventListener(name, callback) {
            events[name] = callback;
        },

        async skipWaiting() {
            self_.skipped = true;
        },

        clients: {
            async claim() {
                self_.claimed = true;
            }
        },

        skipped: false,
        claimed: false,
        events
    };

    const caches_ = {
        async open(name) {
            if (!stores.has(name)) {
                stores.set(name, new FakeCache());
            }

            return stores.get(name);
        },

        async keys() {
            return [...stores.keys()];
        },

        async delete(name) {
            return stores.delete(name);
        },

        _stores: stores
    };

    globalThis.self = self_;
    globalThis.caches = caches_;

    return {
        self: self_,
        caches: caches_,
        stores
    };
}
