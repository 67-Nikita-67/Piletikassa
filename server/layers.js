import { ServiceError } from '../materials/service-errors.js';
import { canEdit } from '../materials/permissions.js';

export {
    ServiceError,
    KIND_TO_CODE,
    serviceErrorHandler
} from '../materials/service-errors.js';

export function createEventService(
    store,
    { now = () => new Date() } = {}
) {
    return {
        async list(query = {}) {
            return store.findAll(query);
        },

        async one(id) {
            const event = await store.findById(id);

            if (!event) {
                throw new ServiceError(
                    'not_found',
                    'Sündmust ei leitud',
                    { id }
                );
            }

            return event;
        },

        async buy(id, qty) {
            if (
                !Number.isInteger(id) ||
                !Number.isInteger(qty) ||
                qty < 1 ||
                qty > 10
            ) {
                throw new ServiceError(
                    'invalid',
                    'Vigane sisend'
                );
            }

            const event = await store.findById(id);

            if (!event) {
                throw new ServiceError(
                    'invalid',
                    'Sündmust ei leitud',
                    { id }
                );
            }

            if (new Date(event.start) <= now()) {
                throw new ServiceError(
                    'conflict',
                    'Sündmus on alanud'
                );
            }

            if (event.seats - event.sold < qty) {
                throw new ServiceError(
                    'conflict',
                    'Vabu kohti ei jätku'
                );
            }

            return store.addOrder({
                event: id,
                qty
            });
        },

        async update(id, change, user) {
            if (!user) {
                throw new ServiceError(
                    'unauthenticated',
                    'Logi sisse'
                );
            }

            if (!canEdit(user)) {
                throw new ServiceError(
                    'forbidden',
                    'Puudub õigus'
                );
            }

            const event = await store.update(id, change);

            if (!event) {
                throw new ServiceError(
                    'not_found',
                    'Sündmust ei leitud',
                    { id }
                );
            }

            return event;
        }
    };
}

export function createEventsController(
    service,
    { orderBase = '/api/orders' } = {}
) {
    return {
        async list(req, res) {
            return res.json(
                await service.list(req.query)
            );
        },

        async one(req, res) {
            return res.json(
                await service.one(Number(req.params.id))
            );
        },

        async buy(req, res) {
            const id = Number(
                req.params?.id ?? req.body.event
            );

            const order = await service.buy(
                id,
                req.body.qty
            );

            return res.status(201)
                .location(orderBase + '/' + order.id)
                .json(order);
        },

        async update(req, res) {
            return res.json(
                await service.update(
                    Number(req.params.id),
                    req.body,
                    req.user
                )
            );
        }
    };
}