import * as K from '../server/channels.js';
import { createFakeConnection } from './fake-connection.js';
import { createCheck } from './c08-check.js';

const { on, finish } = createCheck();

const hub = K.createHub();

const a = createFakeConnection('a');
const b = createFakeConnection('b');
const c = createFakeConnection('c');

hub.join(a, 'event:1');
hub.join(b, 'event:1');
hub.join(c, 'event:2');

on('Kanaleid', hub.channelCount(), 2);
on('Liikmeid', hub.members('event:1'), 2);
on('Teate saajad', hub.send('event:1', { free: 5 }), 2);
on('Teine kanal', c.sent.length, 0);
on('Teate sisu', JSON.parse(a.sent[0]).free, 5);
on('Tundmatu kanal', hub.send('event:99', {}), 0);

hub.leave(a, 'event:1');

on('Liikmeid pärast lahkumist', hub.members('event:1'), 1);

hub.leave(b, 'event:1');

on('Tühi kanal kustutatud', hub.channelCount(), 1);

const d = createFakeConnection('d');

hub.join(d, 'x');
hub.join(d, 'y');
hub.join(d, 'z');

on('Kolm kanalit', hub.channelsOf(d).sort(), ['x', 'y', 'z']);

hub.leaveAll(d);

on('Kõik kanalid eemaldatud', hub.channelsOf(d), []);
on('Kanaleid alles', hub.channelCount(), 1);

const e = createFakeConnection('e');

hub.join(e, 'k');
e.close(1000);

on('Suletud ühendus', hub.send('k', {}), 0);

const verify = token => token === 'hea' ? { id: 7 } : null;

on('Cookie', K.authConnection({ cookie: 'hea' }, verify).via, 'cookie');
on('Vigane cookie', K.authConnection({ cookie: 'paha' }, verify).code, 4401);

on(
    'Esimene sõnum',
    K.authConnection({
        firstMessage: { kind: 'auth', token: 'hea' }
    }, verify).via,
    'message'
);

on('Autentimata', K.authConnection({}, verify).ok, false);

on('4401', K.shouldReconnect(K.CLOSE_CODES.unauthenticated), false);
on('4403', K.shouldReconnect(K.CLOSE_CODES.forbidden), false);
on('1000', K.shouldReconnect(K.CLOSE_CODES.healthy), false);
on('4429', K.shouldReconnect(K.CLOSE_CODES.overload), true);
on('4503', K.shouldReconnect(K.CLOSE_CODES.shuttingDown), true);
on('1006', K.shouldReconnect(1006), true);

const reconnect = K.createReconnector({
    base: 500,
    factor: 2,
    cap: 30000,
    jitter: 0
});

const delays = [
    reconnect.nextDelay(),
    reconnect.nextDelay(),
    reconnect.nextDelay()
];

on('Esimene katse', delays[0], 500);
on('Teine katse', delays[1], 1000);
on('Kolmas katse', delays[2], 2000);
on('Katseid', reconnect.attempts(), 3);

reconnect.succeeded();

on('Nullimine', reconnect.attempts(), 0);
on('Uus katse', reconnect.nextDelay(), 500);

const load = K.createReconnector({
    base: 500,
    cap: 3000,
    jitter: 0
});

for (let i = 0; i < 10; i++) {
    load.nextDelay();
}

on('Maksimaalne ooteaeg', load.nextDelay(), 3000);

const jitter = K.createReconnector({
    base: 1000,
    jitter: 0.3
}).nextDelay();

on('Jitter', jitter >= 700 && jitter <= 1300, true);

const heartbeat = K.createHeartbeat();

const p = createFakeConnection('p');
const q = createFakeConnection('q');

heartbeat.add(p);
heartbeat.add(q);

on('Esimene ring', heartbeat.round(), []);
on('Ping', [p.pings.length, q.pings.length], [1, 1]);

heartbeat.pong(p);

const dead = heartbeat.round().map(x => x.name);

on('Vastamata ühendus', dead, ['q']);
on('Järgmine ring', heartbeat.round().map(x => x.name), ['p']);

console.log('Sulgemiskoodid:');

console.table(
    Object.entries(K.CLOSE_CODES).map(([name, code]) => ({
        name,
        code,
        reconnect: K.shouldReconnect(code)
    }))
);

console.log('Taasühenduse ooteajad:', delays);
console.log('Katkenud ühendus:', dead);

finish();