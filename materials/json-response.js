export function json(res, code, data, headers = {}) {
    const body = JSON.stringify(data);

    res.writeHead(code, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(body),
        ...headers
    });

    res.end(body);
}