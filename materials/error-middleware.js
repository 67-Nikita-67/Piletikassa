export function errorHandler(
    response,
    log = console.error
) {
    return (err, req, res, next) => {
        if (res.headersSent) {
            return next(err);
        }

        const conditions = {
            requestId: req.id,
            route: req.method + ' ' + req.originalUrl
        };

        const {
            code,
            body,
            logEntry
        } = response(err, conditions);

        log(logEntry);

        return res.status(code).json(body);
    };
}

export function simpleResponse(err, conditions) {
    const code = err.status ?? err.code ?? 500;

    return {
        code,

        body: {
            err: code >= 500
                ? 'Serveri sisemine viga'
                : err.message,

            request: conditions.requestId
        },

        logEntry:
            '[' + conditions.requestId + '] ' +
            code + ' ' + err.message
    };
}