export const SCHEMAS = {
    Event: {
        type: 'object',

        required: [
            'id', 'name', 'venue', 'start',
            'seats', 'sold', 'price'
        ],

        fields: {
            id: 'integer',
            name: 'string',
            venue: 'string',
            start: 'string',
            seats: 'integer',
            sold: 'integer',
            price: 'number'
        }
    },

    List: {
        type: 'object',

        required: [
            'total', 'page', 'per', 'pages', 'rows'
        ],

        fields: {
            total: 'integer',
            page: 'integer',
            per: 'integer',
            pages: 'integer',
            rows: 'array'
        }
    },

    NewOrder: {
        type: 'object',

        required: [
            'event', 'qty', 'buyer', 'email'
        ],

        fields: {
            event: 'integer',
            qty: 'integer',
            buyer: 'string',
            email: 'string',
            note: 'string'
        }
    },

    Order: {
        type: 'object',

        required: [
            'id', 'event', 'qty', 'createdAt'
        ],

        fields: {
            id: 'integer',
            event: 'integer',
            qty: 'integer',
            createdAt: 'string'
        }
    },

    Error: {
        type: 'object',

        required: ['err', 'code'],

        fields: {
            err: 'string',
            code: 'string',
            fields: 'object',
            detail: 'object'
        }
    }
};

export function toType(value) {
    if (Array.isArray(value)) {
        return 'array';
    }

    if (value === null) {
        return 'null';
    }

    if (Number.isInteger(value)) {
        return 'integer';
    }

    return typeof value === 'number'
        ? 'number'
        : typeof value;
}