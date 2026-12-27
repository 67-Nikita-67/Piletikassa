import * as V from '../server/cache.js';
import { createCheck } from './c08-check.js';

const { on, finish } = createCheck();

function makeStream(strategy, cap = 3) {
    const out = [];

    const stream = V.createStream({
        strategy,
        cap,
        send: value => out.push(value)
    });

    return { stream, out };
}

let { stream, out } = makeStream('last_only');

[1, 2, 3, 4, 5].forEach(x => stream.add(x));

on('Last only pending', stream.pending(), 1);

stream.clear(10);

on('Last only', out, [5]);
on('Last only lost', stream.lost(), 4);

const lastOnly = {
    sent: out.join(', '),
    lost: stream.lost()
};

({ stream, out } = makeStream('drop_new', 3));

[1, 2, 3, 4, 5].forEach(x => stream.add(x));

stream.clear(10);

on('Drop new', out, [1, 2, 3]);
on('Drop new lost', stream.lost(), 2);

const dropNew = {
    sent: out.join(', '),
    lost: stream.lost()
};

({ stream, out } = makeStream('drop_old', 3));

[1, 2, 3, 4, 5].forEach(x => stream.add(x));

stream.clear(10);

on('Drop old', out, [3, 4, 5]);

const dropOld = {
    sent: out.join(', '),
    lost: stream.lost()
};

({ stream, out } = makeStream('buffer', 3));

[1, 2, 3, 4, 5].forEach(x => stream.add(x));

on('Buffer pending', stream.pending(), 5);
on('Buffer lost', stream.lost(), 0);

const buffered = {
    pending: stream.pending(),
    lost: stream.lost()
};

({ stream, out } = makeStream('drop_old', 10));

[1, 2, 3, 4, 5].forEach(x => stream.add(x));

on('Aeglane klient', stream.clear(2), 2);
on('Ootel 3', stream.pending(), 3);

on('Väike puhver', V.shouldClose(1000), false);
on('Suur puhver', V.shouldClose(2000000), true);

on(
    'Last only kaotus',
    V.STRATEGIES.last_only.loses,
    'vahepealsed seisud'
);

on(
    'Piiramatu puhver',
    V.STRATEGIES.buffer.fits.includes('mitte kunagi'),
    true
);

let at = 0;

const cache = V.createCache({
    ttl: 100,
    cap: 3,
    clock: () => at
});

on('Tühi cache', cache.read('a'), undefined);

cache.write('a', { x: 1 }, ['event:3']);

on('Tagasi lugemine', cache.read('a'), { x: 1 });
on('Cache hit', cache.stats().hits, 1);

at = 150;

on('TTL aegus', cache.read('a'), undefined);
on('Aegunud kirje kustutatud', cache.size(), 0);

at = 200;

cache.write('1', 'a');
cache.write('2', 'b');
cache.write('3', 'c');

cache.read('1');
cache.write('4', 'd');

on('Cache piirang', cache.size(), 3);
on('Loetud kirje säilis', cache.read('1'), 'a');
on('Vanim kirje kadus', cache.read('2'), undefined);

const cache2 = V.createCache({
    ttl: 1000000,
    clock: () => 0
});

cache2.write('list', [1], ['event:3', 'event:4']);
cache2.write('search:x', [1], ['event:3']);
cache2.write('report', [1], ['event:9']);

const removed = cache2.evictTag('event:3');

on('Sildiga eemaldatud', removed, 2);
on('Sidumata kirje säilis', cache2.read('report'), [1]);
on('Seotud kirje kadus', cache2.read('list'), undefined);

on('Salajane', V.mayCache({ secret: true }).allowed, false);
on('Kasutajapõhine', V.mayCache({ perUser: true }).allowed, false);

on(
    'Privaatsus',
    V.mayCache({ perUser: true }).reason.includes('teise kasutaja'),
    true
);

on('Lühike TTL', V.mayCache({ changesOften: true }).ttl, 5000);
on('Pikk TTL', V.mayCache({}).ttl, 300000);

console.log('Tagasisurve strateegiad:');

console.table({
    last_only: lastOnly,
    drop_new: dropNew,
    drop_old: dropOld,
    buffer: buffered
});

console.log('Sildiga eemaldatud kirjeid:', removed);

console.table({
    smallBuffer: V.shouldClose(1000),
    largeBuffer: V.shouldClose(2000000),
    secretCache: V.mayCache({ secret: true }).allowed,
    perUserCache: V.mayCache({ perUser: true }).allowed,
    shortTTL: V.mayCache({ changesOften: true }).ttl,
    longTTL: V.mayCache({}).ttl
});

finish();