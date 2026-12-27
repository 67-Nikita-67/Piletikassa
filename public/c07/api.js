import { API_BASE } from '/c07-config.js';

async function request(path, options = {}) {
    const response = await fetch(
        API_BASE + path,
        options
    );

    const body = await response.json();

    if (!response.ok) {
        const error = new Error(
            body.err || 'Päring ebaõnnestus'
        );

        error.status = response.status;
        error.code = body.code;
        error.fields = body.fields;

        throw error;
    }

    return {
        status: response.status,

        location: response.headers.get('Location'),

        body
    };
}

export const api = {
    events(query = {}) {
        const params = new URLSearchParams(query);

        const suffix = params.size
            ? '?' + params.toString()
            : '';

        return request('/events' + suffix);
    },

    event(id) {
        return request(
            '/events/' + encodeURIComponent(id)
        );
    },

    seatmap(id) {
        return request(
            '/events/' +
            encodeURIComponent(id) +
            '/seatmap'
        );
    },

    buyTickets(order) {
        return request('/orders', {
            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify(order)
        });
    }
};