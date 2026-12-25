export class RuntimeError extends Error {
    constructor(message, code = 500, detail = null) {
        super(message);

        this.name = 'RuntimeError';
        this.status = code;
        this.detail = detail;
        this.runtimeError = true;
    }
}

export const isRuntimeError = error =>
    error instanceof RuntimeError &&
    error.runtimeError === true;