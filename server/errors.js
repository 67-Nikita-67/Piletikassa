import {
    RuntimeError,
    isRuntimeError
} from '../materials/runtime-error.js';

export class NotFound extends RuntimeError {
    constructor(
        message = 'Kirjet ei leitud',
        detail = null
    ) {
        super(message, 404, detail);

        this.name = 'NotFound';
    }
}

export class InvalidInput extends RuntimeError {
    constructor(
        message = 'Vigane sisend',
        detail = null
    ) {
        super(message, 422, detail);

        this.name = 'InvalidInput';
    }
}

export class Conflict extends RuntimeError {
    constructor(
        message = 'Vastuoluline seis',
        detail = null
    ) {
        super(message, 409, detail);

        this.name = 'Conflict';
    }
}

export function makeErrorResponse(
    { isDev = false } = {}
) {
    return (error, conditions) => {
        const runtime = isRuntimeError(error);

        const code = runtime
            ? error.status
            : 500;

        const body = {
            err: runtime
                ? error.message
                : 'Serveri sisemine viga',

            request: conditions.requestId
        };

        if (runtime && error.detail !== null) {
            body.detail = error.detail;

            if (error.detail?.route) {
                body.route = error.detail.route;
            }
        }

        if (isDev) {
            body.stack = error.stack;
        }

        const logEntry = {
            requestId: conditions.requestId,
            route: conditions.route,
            code,
            name: error.name,
            message: error.message,
            runtime,
            stack: error.stack
        };

        return {
            code,
            body,
            logEntry
        };
    };
}