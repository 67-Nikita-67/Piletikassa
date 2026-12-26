import * as P from '../server/query.js';
import fs from 'node:fs';

import { on, finish } from './c07-check.js';

const DATA = JSON.parse(fs.readFileSync(
    new URL('./c07-events.json', import.meta.url),
    'utf8'
));

function fields(fn) {
    try {
        fn();
        return null;
    } catch (error) {
        return error.fields;
    }
}

on('Default sort', P.readSort(undefined), { field: 'start', dir: 1 });
on('Descending', P.readSort('-price'), { field: 'price', dir: -1 });

on(
    'Unknown sort',
    fields(() => P.readSort('password'))?.sort?.startsWith('lubatud:'),
    true
);

on(
    'Invalid sort',
    fields(() => P.readSort('price; DROP TABLE')) !== null,
    true
);

on('Default page', P.readPage({}).page, 1);
on('Default per', P.readPage({}).per, P.PAGE_DEFAULT);
on('Offset', P.readPage({ page: '3', per: '10' }).offset, 20);
on('Maximum per', P.readPage({ per: '1000000' }).per, P.PAGE_MAX);
on('Negative page', P.readPage({ page: '-5' }).page, 1);
on('Invalid page', P.readPage({ page: 'abc' }).page, 1);
on('Zero per', P.readPage({ per: '0' }).per, P.PAGE_DEFAULT);

on('Venue', P.readFilters({ venue: 'Estonia' }), { venue: 'Estonia' });
on('Price', P.readFilters({ min_price: '20' }), { min_price: 20 });

on(
    'Invalid price',
    Object.keys(fields(() => P.readFilters({ min_price: 'abc' })) ?? {}),
    ['min_price']
);

on(
    'Negative free',
    Object.keys(fields(() => P.readFilters({ free_at_least: '-5' })) ?? {}),
    ['free_at_least']
);

on(
    'Invalid plan',
    fields(() => P.createPlan({ min_price: 'abc' })) !== null,
    true
);

on('Unknown filter', P.readFilters({ password: 'x' }), {});
on('Empty venue', P.readFilters({ venue: '' }), {});

const run = query => P.apply(DATA, P.createPlan(query));

let r = run({});

on('Total', r.total, 4);
on('Pages', r.pages, 1);
on('First event', r.rows[0].name, 'Sügiskontsert');

r = run({ sort: '-price' });

on('Sort price', r.rows.map(row => row.price), [45, 24, 15, 8]);

r = run({ sort: 'free' });

on('Sort free', r.rows[0].name, 'Talveball');

on('Search venue', run({ search: 'krahl' }).total, 1);

on(
    'Price range',
    run({ min_price: '15', max_price: '30' })
        .rows.map(row => row.price).sort((a, b) => a - b),
    [15, 24]
);

on('Free filter', run({ free_at_least: '100' }).total, 2);

r = run({ per: '2', page: '1' });

on('Total before page', r.total, 4);
on('Rows on page', r.rows.length, 2);
on('Pages 2', r.pages, 2);

const page2 = run({ per: '2', page: '2' });

on('Different page', page2.rows[0].id !== r.rows[0].id, true);
on('All rows', r.rows.length + page2.rows.length, 4);

console.table({
    total: r.total,
    rows: r.rows.length,
    pages: r.pages,
    page1: r.rows.map(row => row.id).join(', '),
    page2: page2.rows.map(row => row.id).join(', ')
});

const same = [3, 1, 2].map(id => ({
    id,
    name: 'Event',
    venue: 'X',
    price: 10,
    seats: 1,
    sold: 0,
    start: '2030-01-01'
}));

const stable = P.apply(
    same,
    P.createPlan({ sort: 'price' })
).rows.map(row => row.id);

on('Stable sort', stable, [1, 2, 3]);

console.log('Stabiilne sort:', stable);

r = run({ search: 'xyz' });

on('Empty total', r.total, 0);
on('Empty pages', r.pages, 1);

console.log('Tühi tulemus:', r);

console.table({
    invalidPage: P.readPage({ page: 'abc' }).page,
    zeroPer: P.readPage({ per: '0' }).per,
    maxPer: P.readPage({ per: '1000000' }).per
});

console.log(
    'Vigane filter:',
    fields(() => P.readFilters({ min_price: 'abc' }))
);

console.log(
    'Vigane sort:',
    fields(() => P.readSort('password'))
);

finish();