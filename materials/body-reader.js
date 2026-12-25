export function readBody(req, { limit = 1e6 } = {}) {
    return new Promise((resolve, reject) => {
        let body = '';
        let bytes = 0;

        req.on('data', chunk => {
            bytes += chunk.length;

            if (bytes > limit) {
                reject(
                    Object.assign(
                        new Error('Keha liiga suur'),
                        { code: 413 }
                    )
                );

                req.destroy();
                return;
            }

            body += chunk;
        });

        req.on('end', () => resolve(body));
        req.on('error', reject);
    });
}