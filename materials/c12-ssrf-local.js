import { createServer } from 'node:http';
import { isAllowedExternalUrl } from '../security/csrf.js';

const server = createServer((req, res) => {
    res.end('Local demo');
});

await new Promise(resolve => {
    server.listen(0, '127.0.0.1', resolve);
});

try {
    const port = server.address().port;
    const url = `http://127.0.0.1:${port}/`;

    const before = await fetch(url);
    const after = await isAllowedExternalUrl(url);

    console.table({
        before: {
            status: before.status,
            allowed: true
        },
        after: {
            status: '-',
            allowed: after.ok
        }
    });

    console.log('Põhjus:', after.reason);

    for (const host of ['0.0.0.0', '[::ffff:127.0.0.1]']) {
        const result = await isAllowedExternalUrl(
            `http://${host}:${port}/`
        );

        console.log(host, result);
    }
} finally {
    await new Promise(resolve => server.close(resolve));
}