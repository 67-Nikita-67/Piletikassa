export class ServiceError extends Error {
    constructor(kind, message, detail = null) {
        super(message);
        this.name = 'ServiceError';
        this.kind = kind;
        this.detail = detail;
    }
}

export const KIND_TO_CODE = {
    not_found: 404,
    conflict: 409,
    invalid: 422,
    unauthenticated: 401,
    forbidden: 403
};

export function serviceErrorHandler() {
    return (err, req, res, next) => {
        if (!(err instanceof ServiceError)) {
            return next(err);
        }

        return res.status(
            KIND_TO_CODE[err.kind] ?? 500
        ).json({
            err: err.message,
            ...(err.detail ? { detail: err.detail } : {})
        });
    };
}