import * as X from '../security/xss.js';
import { start } from './vulnerable-server.js';
import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

const server = await start();

const input = '<script>console.log("demo")</script>';

try {
    const reflected = [];

    for (const [kind, base] of [
        ['haavatav', server.vulnerable],
        ['parandatud', server.fixed]
    ]) {
        const html = await (
            await fetch(`${base}/search?q=${encodeURIComponent(input)}`)
        ).text();

        reflected.push({
            kind,
            rawScript: html.includes('<script>'),
            escaped: html.includes('&lt;script&gt;')
        });
    }

    console.log('Peegeldatud XSS:');
    console.table(reflected);

    on('Haavatav', reflected[0].rawScript, true);
    on('Parandatud', reflected[1].rawScript, false);
    on('Põgendatud', reflected[1].escaped, true);

    await fetch(`${server.vulnerable}/comments`, {
        method: 'POST',
        headers: {
            'content-type': 'application/json'
        },
        body: JSON.stringify({ text: input })
    });

    const stored = [];

    for (const [kind, base] of [
        ['haavatav', server.vulnerable],
        ['parandatud', server.fixed]
    ]) {
        const html = await (
            await fetch(`${base}/comments`)
        ).text();

        stored.push({
            kind,
            rawScript: html.includes('<script>'),
            escaped: html.includes('&lt;script&gt;')
        });
    }

    console.log('Salvestatud XSS:');
    console.table(stored);

    on('Üks kommentaar', server.data.comments.length, 1);
    on('Toores kommentaar', server.data.comments[0], input);
    on('Haavatav kommentaar', stored[0].rawScript, true);
    on('Parandatud kommentaar', stored[1].rawScript, false);
    on('Põgendatud kommentaar', stored[1].escaped, true);

    const a = await fetch(`${server.vulnerable}/health`);
    const b = await fetch(`${server.fixed}/health`);

    on('Haavatav CSP', a.headers.has('content-security-policy'), false);
    on('Parandatud CSP', b.headers.has('content-security-policy'), true);

} finally {
    await server.close();
}

on('Kolm liiki', Object.keys(X.KINDS).length, 3);
on('Reflected', X.KINDS.reflected.lifetime, 'üks päring');
on('Stored', X.KINDS.stored.toWhom.includes('KÕIK'), true);
on('DOM', X.KINDS.dom_based.where.includes('ei näe'), true);

on('Õige API', X.RIGHT_API.text.includes('textContent'), true);
on('Vale API', X.WRONG_API.text.includes('innerHTML'), true);
on('Eval', X.WRONG_API.worse.includes('eval'), true);

const urls = [
    ['https://piletikassa.ee/x', true],
    ['/orders/42', true],
    ['javascript:alert(1)', false],
    ['JaVaScRiPt:alert(1)', false],
    ['data:text/html,test', false],
    ['file:///test.txt', false],
    ['%%%', true]
];

console.log('URL kontroll:');

console.table(urls.map(([url, expected]) => {
    const safe = X.isSafeUrl(url);

    on(url, safe, expected);

    return { url, safe };
}));

console.log('Neli väljundikonteksti:');

console.table(
    ['text', 'attribute', 'url', 'script'].map(context => ({
        context,
        result: X.escapeFor(context, input)
    }))
);

on('Tekst', X.escapeFor('text', '<b>'), '&lt;b&gt;');

on(
    'Atribuut',
    X.escapeFor('attribute', '"test"'),
    '&quot;test&quot;'
);

on('URL', X.escapeFor('url', 'javascript:alert(1)'), '#');

on(
    'URL ampersand',
    X.escapeFor('url', 'https://example.com/?a=1&b=2'),
    'https://example.com/?a=1&amp;b=2'
);

on('Script safe', X.escapeFor('script', input).includes('<'), false);

on(
    'Script roundtrip',
    JSON.parse(X.escapeFor('script', input)),
    input
);

on('Toores väärtus', X.RULE.inStore, 'toores väärtus');

const policy = X.cspFor(X.PAGE);

const noncePolicy = X.cspFor(X.PAGE, {
    nonce: 'abc123'
});

const badPolicy =
    "default-src 'self'; script-src 'unsafe-inline'; object-src 'none'";

console.log('CSP:');
console.log(policy);

console.table({
    correct: X.gradeCsp(policy).ok,
    withNonce: X.gradeCsp(noncePolicy).ok,
    unsafeInline: X.gradeCsp(badPolicy).ok
});

on('Default', policy.includes("default-src 'none'"), true);
on('Script', policy.includes("script-src 'self'"), true);
on('Fonts', policy.includes("font-src 'none'"), true);
on('Objects', policy.includes("object-src 'none'"), true);
on('Frames', policy.includes("frame-ancestors 'none'"), true);

on('CSP korras', X.gradeCsp(policy).ok, true);
on('Nonce', noncePolicy.includes("'nonce-abc123'"), true);
on('Nonce korras', X.gradeCsp(noncePolicy).ok, true);
on('Unsafe-inline', X.gradeCsp(badPolicy).ok, false);
on('Wildcard', X.gradeCsp("default-src *").ok, false);
on('Default puudub', X.gradeCsp("script-src 'self'").ok, false);

finish();