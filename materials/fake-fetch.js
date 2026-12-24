
export class FakeResponse {
    constructor({
        status = 200,
        body = null,
        headers = {},
        text = null
    } = {}) {
        this.status = status;
        this.ok = status >= 200 && status < 300;
        this.statusText = status === 200 ? "OK" : "Viga";
        this._body = body;
        this._text = text;

        this.headers = new Map(
            Object.entries(headers)
        );
    }

    async json() {
        if (this._text !== null) {
            return JSON.parse(this._text);
        }

        return this._body;
    }

    async text() {
        return this._text ?? JSON.stringify(this._body);
    }
}

export function fakeFetch(plan) {
    let i = 0;

    const f = async (url, options = {}) => {
        f.calls.push({
            url,
            options,
            at: Date.now()
        });

        const step = plan[
            Math.min(i, plan.length - 1)
        ];

        i++;

        if (step.delay) {
            await new Promise(resolve =>
                setTimeout(resolve, step.delay)
            );
        }

        if (options.signal?.aborted) {
            throw options.signal.reason;
        }

        if (step.networkError) {
            throw new TypeError("Failed to fetch");
        }

        return new FakeResponse(step);
    };

    f.calls = [];

    return f;
}
