import { makeTestPool } from './c09-db.js';
import { createEventRepo, rowToEvent } from '../db/repo.js';
import { createCheck } from './c09-check.js';

const { on, finish } = createCheck();

const pool = makeTestPool();
const repo = createEventRepo(pool);

try {
    const source = {
        id: 7,
        name: 'X',
        starts_at: '2026-10-04 19:00:00',
        seat_count: 12,
        price: '24.00',
        venue_name: 'Vanemuine',
        venue_city: 'Tartu'
    };

    const shape = rowToEvent(source);

    on('Hind', shape.price, 24);
    on('Hinna tüüp', typeof shape.price, 'number');
    on('Venue', shape.venue, { name: 'Vanemuine', city: 'Tartu' });
    on('Nimed', [shape.startsAt, shape.seatCount], ['2026-10-04 19:00:00', 12]);

    on(
        'SQL veerud puuduvad',
        ['starts_at', 'seat_count', 'venue_name'].filter(k => k in shape),
        []
    );

    on('ID ja nimi', [shape.id, shape.name], [7, 'X']);
    on('Sõne liitmine', '24.00' + 2, '24.002');
    on('Arvu liitmine', shape.price + 2, 26);

    const all = await repo.findAll({ per: 5 });

    on('Nimekiri', all.length > 0, true);
    on('Piirang', all.length <= 5, true);
    on('Price', typeof all[0].price, 'number');
    on('Free puudub', all[0].free, undefined);
    on('Venue city', typeof all[0].venue.city, 'string');

    const total = await repo.readTotal();

    on('Total', total >= all.length, true);
    on('Üks sündmus', (await repo.findById(all[0].id)).name, all[0].name);

    const missing = await repo.findById(999999);

    on('Olematu', missing, null);

    const asc = (await repo.findAll({
        sort: 'price', dir: 'ASC', per: 50
    })).map(r => r.price);

    on('ASC', asc.every((v, i) => i === 0 || asc[i - 1] <= v), true);

    const desc = (await repo.findAll({
        sort: 'price', dir: 'DESC', per: 50
    })).map(r => r.price);

    on('DESC', desc.every((v, i) => i === 0 || desc[i - 1] >= v), true);

    on(
        'Tundmatu sort',
        (await repo.findAll({ sort: 'password_hash' })).length > 0,
        true
    );

    on(
        'Otsing',
        (await repo.findAll({ search: all[0].name.slice(0, 4) }))
            .some(row => row.id === all[0].id),
        true
    );

    on(
        'Tühi otsing',
        (await repo.findAll({ search: 'zzz-ei-ole-olemas-zzz' })).length,
        0
    );

    const [[venue]] = await pool.query('SELECT id FROM venue LIMIT 1');
    const [[user]] = await pool.query('SELECT id FROM user LIMIT 1');

    await pool.execute(
        'DELETE FROM event WHERE name = ?',
        ['Proovikontsert (repo)']
    );

    const added = await repo.add({
        venueId: venue.id,
        organizerId: user.id,
        name: 'Proovikontsert (repo)',
        startsAt: '2026-11-11 18:00:00',
        seatCount: 40,
        price: 19.5
    });

    on('Uus objekt', added.name, 'Proovikontsert (repo)');
    on('Uus hind', added.price, 19.5);

    on('Muudetud hind', (await repo.update(added.id, { price: 21 })).price, 21);

    on(
        'Domeeni nimi',
        (await repo.update(added.id, { seatCount: 50 })).seatCount,
        50
    );

    on(
        'SQL veerg ei muutu',
        (await repo.update(added.id, { seat_count: 60 })).seatCount,
        50
    );

    const unknown = await repo.update(added.id, { password_hash: 'x' });

    on('Tundmatu väli', unknown.price, 21);

    const missingUpdate = await repo.update(999999, { price: 1 });

    on('Olematu muutmine', missingUpdate, null);

    const same = await repo.update(added.id, { price: 21 });

    on('Sama väärtus', same.id, added.id);

    const removed = await repo.remove(added.id);
    const removedAgain = await repo.remove(added.id);

    on('Kustutatud', removed, true);
    on('Teine kustutamine', removedAgain, false);
    on('Ei leitud', await repo.findById(added.id), null);

    console.table({
        beforeType: typeof source.price,
        afterType: typeof shape.price,
        stringPlus2: source.price + 2,
        numberPlus2: shape.price + 2
    });

    console.log('rowToEvent:', shape);

    console.table({
        findMissing: missing,
        updateMissing: missingUpdate,
        updateSame: same.id,
        unknownField: unknown.price,
        firstRemove: removed,
        secondRemove: removedAgain
    });

    console.log('Lisatud objekt:', added);
} finally {
    await pool.end();
}

finish();