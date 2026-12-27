import { SCHEMAS } from './api-schemas.js';

export const CONTRACT = {
    info: {
        title: 'Piletikassa API',
        version: '1.0.0'
    },

    servers: [
        { url: '/api/v1' }
    ],

    paths: {
        '/events': {
            get: {
                summary: 'Sündmuste loend',

                parameters: [
                    {
                        name: 'search',
                        in: 'query',
                        schema: {
                            type: 'string',
                            maxLength: 100
                        }
                    },
                    {
                        name: 'page',
                        in: 'query',
                        schema: {
                            type: 'integer',
                            minimum: 1
                        }
                    },
                    {
                        name: 'per',
                        in: 'query',
                        schema: {
                            type: 'integer',
                            minimum: 1,
                            maximum: 100
                        }
                    }
                ],

                responses: {
                    200: {
                        description: 'Leheküljestatud loend',
                        schema: 'List'
                    }
                }
            }
        },

        '/events/{id}': {
            get: {
                summary: 'Üks sündmus',

                parameters: [
                    {
                        name: 'id',
                        in: 'path',
                        required: true,
                        schema: {
                            type: 'integer'
                        }
                    }
                ],

                responses: {
                    200: {
                        description: 'Sündmus',
                        schema: 'Event'
                    },

                    404: {
                        description: 'Ei leitud',
                        schema: 'Error'
                    }
                }
            }
        },

        '/orders': {
            post: {
                summary: 'Loo ost',

                requestBody: {
                    required: true,
                    schema: 'NewOrder'
                },

                responses: {
                    201: {
                        description: 'Loodud',
                        schema: 'Order',

                        headers: ['Location']
                    },

                    422: {
                        description: 'Vigane sisend',
                        schema: 'Error'
                    },

                    409: {
                        description: 'Vabu kohti ei jätku',
                        schema: 'Error'
                    }
                }
            }
        }
    },

    schemas: SCHEMAS
};