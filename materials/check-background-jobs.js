import * as T from '../server/background-jobs.js';
import { createCheck } from './c08-check.js';

const { on, finish } = createCheck();

let at = 1000;

const idem = T.createIdempotency({
    ttl: 5000,
    clock: () => at
});

const first = idem.start('v1', 'hash-a');
const running = idem.start('v1', 'hash-a');

on('Uus võti', first.kind, 'next');
on('Pooleli', running.kind, 'running');

idem.finish('v1', { id: 7001 });

const repeat = idem.start('v1', 'hash-a');

on('Korduv päring', repeat.kind, 'repeat');
on('Sama vastus', repeat.response.id, 7001);

const conflict = idem.start('v1', 'hash-b');

on('Erinev keha', conflict.kind, 'conflict');
on('Teine võti', idem.start('v2', 'hash-c').kind, 'next');

idem.abort('v2');

on('Katkestatud võti', idem.start('v2', 'hash-c').kind, 'next');

at += 10000;

on('Võti aegus', idem.start('v1', 'hash-a').kind, 'next');

let clock = 0;

const queue = T.createQueue({
    maxAttempts: 3,
    clock: () => clock
});

queue.add('email', { target: 'a@b.ee' });
queue.add('pdf', { order: 1 });

on('Ootel 2', queue.pending(), 2);

const handlers = {
    email: async () => 'sent',
    pdf: async () => 'done'
};

const result = await queue.process(handlers);

on('Esimene töö', result.ok, true);
on('Tulemus', result.result, 'sent');

await queue.process(handlers);

on('Ootel 0', queue.pending(), 0);
on('Valmis 2', queue.done(), 2);

const queue2 = T.createQueue({
    clock: () => clock
});

on(
    'Uus korduvusvõti',
    queue2.add('email', {}, {
        idempotencyKey: 'order:1'
    }) !== null,
    true
);

on(
    'Korduv töö',
    queue2.add('email', {}, {
        idempotencyKey: 'order:1'
    }),
    null
);

on('Ainult üks töö', queue2.pending(), 1);

const queue3 = T.createQueue({
    maxAttempts: 3,
    clock: () => clock
});

queue3.add('failing', {});

const failingHandlers = {
    failing: async () => {
        throw new Error('SMTP maas');
    }
};

let last;

for (let i = 0; i < 3; i++) {
    last = await queue3.process(failingHandlers);
}

on('Kolmas katse', last.retried, false);
on('Surnud töö', queue3.dead().length, 1);
on('Töö viga', queue3.dead()[0].err, 'SMTP maas');
on('Katsete arv', queue3.dead()[0].attempts, 3);
on('Järjekord tühi', queue3.pending(), 0);

const job = T.mailJob({
    id: 7001,
    email: 'mari@example.ee'
}, {
    name: 'Sügiskontsert'
});

on('Kirja liik', job.kind, 'email');
on('Saaja', job.data.target, 'mari@example.ee');
on('Pealkiri', job.data.topic.includes('Sügiskontsert'), true);
on('Kirja võti', job.data.idempotencyKey, 'email:order:7001');

const T0 = 1700000000000;

on(
    'Sama tund',
    T.windowKey('expired', T0, 3600000),
    T.windowKey('expired', T0 + 1800000, 3600000)
);

on(
    'Järgmine tund',
    T.windowKey('expired', T0, 3600000) !==
    T.windowKey('expired', T0 + 3700000, 3600000),
    true
);

const holds = [
    { id: 1, state: 'pending', expiresAt: 100 },
    { id: 2, state: 'pending', expiresAt: 500 },
    { id: 3, state: 'purchased', expiresAt: 100 },
    { id: 4, state: 'expired', expiresAt: 50 }
];

const released = T.releaseExpiredHolds(holds, 200);

on('Aegunud hoid', released, [1]);
on('Ostetud hoid jääb', holds[2].state, 'purchased');
on('Tulevikus hoid jääb', holds[1].state, 'pending');

const secondRun = T.releaseExpiredHolds(holds, 200);

on('Teine jooks', secondRun, []);

console.log('Idempotentsus:');

console.table({
    first: first.kind,
    running: running.kind,
    repeat: repeat.kind,
    conflict: conflict.kind
});

console.log('Surnud tööd:');
console.table(queue3.dead());

console.log('E-kirja töö:', job);

console.log('Vabastatud hoiud:', released);
console.table(holds);
console.log('Teine jooks:', secondRun);

finish();