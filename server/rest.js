export {
    applyPut,
    applyPatch,
    inputCode,
    wrongMethod
} from '../materials/rest-mechanics.js';

export const ROUTES = {
    events: '/api/events',

    event: id =>
        '/api/events/' + id,

    seatmap: id =>
        '/api/events/' + id + '/seatmap',

    orders: '/api/orders',

    order: id =>
        '/api/orders/' + id,

    cancellation: id =>
        '/api/orders/' + id + '/cancellation'
};

export const ALLOWED = {
    events: [
        'GET', 'HEAD', 'POST', 'OPTIONS'
    ],

    event: [
        'GET', 'HEAD', 'PUT', 'PATCH',
        'DELETE', 'OPTIONS'
    ],

    seatmap: [
        'GET', 'HEAD', 'OPTIONS'
    ],

    orders: [
        'GET', 'HEAD', 'POST', 'OPTIONS'
    ],

    order: [
        'GET', 'HEAD', 'PUT', 'OPTIONS'
    ],

    cancellation: [
        'GET', 'HEAD', 'POST', 'DELETE', 'OPTIONS'
    ]
};

export const STATUS = {
    brokenJson: 400,
    negativeCount: 422,
    unknownEventInOrder: 422,
    eventGone: 404,
    seatTaken: 409,
    tooManyTickets: 409,
    cancelledTwice: 409,
    noLogin: 401,
    notOrganizer: 403
};

export function versioned(route, version = 'v1') {
    return route.replace(
        /^\/api(?=\/|$)/,
        '/api/' + version
    );
}