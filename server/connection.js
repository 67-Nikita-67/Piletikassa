export function baseUrl(env = {}) {
    const value = env.API_URL ||
        'http://localhost:' +
        (env.PORT || 3000) +
        '/api/v1';

    return value.replace(/\/+$/, '');
}

export function corsOptions(env = {}) {
    const origins = (env.CORS_ORIGINS ?? '')
        .split(',')
        .map(value => value.trim())
        .filter(value => value && value !== '*');

    return {
        origins,

        credentials: origins.length > 0,

        methods: [
            'GET',
            'HEAD',
            'POST',
            'PUT',
            'PATCH',
            'DELETE',
            'OPTIONS'
        ],

        exposedHeaders: [
            'Location',
            'X-Request-Id'
        ],

        maxAge: 600
    };
}

export function isAllowed(settings, origin) {
    return !origin ||
        settings.origins.includes(origin);
}

export function corsMiddleware(settings) {
    return (req, res, next) => {
        const origin = req.get('Origin');

        res.vary('Origin');

        if (origin && isAllowed(settings, origin)) {
            res.setHeader(
                'Access-Control-Allow-Origin',
                origin
            );

            if (settings.credentials) {
                res.setHeader(
                    'Access-Control-Allow-Credentials',
                    'true'
                );
            }

            res.setHeader(
                'Access-Control-Allow-Methods',
                settings.methods.join(', ')
            );

            res.setHeader(
                'Access-Control-Allow-Headers',
                'Content-Type, X-Request-Id'
            );

            res.setHeader(
                'Access-Control-Expose-Headers',
                settings.exposedHeaders.join(', ')
            );

            res.setHeader(
                'Access-Control-Max-Age',
                String(settings.maxAge)
            );
        }

        if (req.method === 'OPTIONS') {
            return res.status(204).end();
        }

        next();
    };
}

function cell(requests, httpCache, why) {
    return {
        requests,
        httpCache,
        why
    };
}

export const STYLES = {
    REST: {
        events: cell(
            1, true,
            'GET sündmuste nimekiri'
        ),

        seatmap: cell(
            2, true,
            'GET sündmus ja saaliplaan'
        ),

        buyTickets: cell(
            1, false,
            'POST muudab serveri seisu'
        )
    },

    GraphQL: {
        events: cell(
            1, false,
            'POST GraphQL päring'
        ),

        seatmap: cell(
            1, false,
            'Üks pesastatud päring'
        ),

        buyTickets: cell(
            1, false,
            'POST GraphQL mutatsioon'
        )
    },

    gRPC: {
        events: cell(
            1, false,
            'RPC sündmuste nimekiri'
        ),

        seatmap: cell(
            2, false,
            'Kaks RPC kutset'
        ),

        buyTickets: cell(
            1, false,
            'RPC ostu loomine'
        )
    }
};

export function suggestStyle({
    client,
    latencySensitive = false,
    entityDepth = 1
} = {}) {
    if (client === 'service' && latencySensitive) {
        return 'gRPC';
    }

    if (client === 'mobile' && entityDepth >= 3) {
        return 'GraphQL';
    }

    return 'REST';
}