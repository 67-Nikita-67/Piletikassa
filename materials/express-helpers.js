export const wrap = handler => (req, res, next) =>
    Promise.resolve(
        handler(req, res, next)
    ).catch(next);

export function notFound(req, res) {
    res.status(404).json({
        err: 'Tundmatu tee',
        route: req.originalUrl
    });
}