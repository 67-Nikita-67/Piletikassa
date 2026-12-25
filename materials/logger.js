export function logger(write = console.log) {
    return (req, res, next) => {
        const start = process.hrtime.bigint();

        res.on('finish', () => {
            const ms = Number(
                process.hrtime.bigint() - start
            ) / 1e6;

            write(
                req.method + ' ' +
                req.originalUrl + ' ' +
                res.statusCode + ' ' +
                ms.toFixed(1) + ' ms'
            );
        });

        next();
    };
}