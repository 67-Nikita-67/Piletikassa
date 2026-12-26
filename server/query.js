import { readPage } from '../materials/read-page.js';

export {
    readPage,
    PAGE_DEFAULT,
    PAGE_MAX
} from '../materials/read-page.js';

export { apply } from '../materials/plan-apply.js';

export const SORTABLE = [
    'start',
    'name',
    'price',
    'free'
];

export const FILTERABLE = [
    'venue',
    'min_price',
    'max_price',
    'free_at_least'
];

function invalid(fields) {
    return Object.assign(
        new Error('Vigane päring'),
        { fields }
    );
}

export function readSort(sort) {
    if (sort === undefined || sort === '') {
        return {
            field: 'start',
            dir: 1
        };
    }

    const dir =
        typeof sort === 'string' && sort.startsWith('-')
            ? -1
            : 1;

    const field = typeof sort === 'string'
        ? sort.slice(dir === -1 ? 1 : 0)
        : null;

    if (!SORTABLE.includes(field)) {
        throw invalid({
            sort: 'lubatud: ' + SORTABLE.join(', ')
        });
    }

    return { field, dir };
}

export function readFilters(query = {}) {
    const filters = {};
    const fields = {};

    for (const key of FILTERABLE) {
        const raw = query[key];

        if (raw === undefined || raw === '') {
            continue;
        }

        if (key === 'venue') {
            if (typeof raw === 'string') {
                filters[key] = raw;
            } else {
                fields[key] = 'Ootasin teksti';
            }

            continue;
        }

        const value =
            typeof raw === 'string' || typeof raw === 'number'
                ? Number(raw)
                : NaN;

        if (
            !Number.isFinite(value) ||
            value < 0 ||
            String(raw).trim() === '' ||
            (
                key === 'free_at_least' &&
                !Number.isInteger(value)
            )
        ) {
            fields[key] = 'Ootasin mittenegatiivset arvu';
        } else {
            filters[key] = value;
        }
    }

    if (filters.min_price > filters.max_price) {
        fields.max_price = 'Väiksem kui min_price';
    }

    if (Object.keys(fields).length) {
        throw invalid(fields);
    }

    return filters;
}

export function createPlan(query = {}) {
    return {
        search: typeof query.search === 'string'
            ? query.search.trim()
            : '',

        filters: readFilters(query),
        sort: readSort(query.sort),

        ...readPage(query)
    };
}