import { toType } from '../materials/api-schemas.js';

export { CONTRACT } from '../materials/api-contract.js';

export function checkSchema(contract, name, value) {
    const schema = contract.schemas[name];

    if (!schema) {
        return ['tundmatu skeem: ' + name];
    }

    if (toType(value) !== 'object') {
        return ['ootasin object, sain ' + toType(value)];
    }

    const errors = [];

    for (const key of schema.required) {
        if (!Object.hasOwn(value, key) || value[key] === undefined) {
            errors.push('puudub nõutud väli: ' + key);
        }
    }

    for (const [key, item] of Object.entries(value)) {
        if (!Object.hasOwn(schema.fields, key)) {
            errors.push('lepingus puuduv väli: ' + key);
            continue;
        }

        if (
            item === undefined &&
            schema.required.includes(key)
        ) {
            continue;
        }

        if (
            item === null &&
            !schema.required.includes(key)
        ) {
            continue;
        }

        const expected = schema.fields[key];
        const actual = toType(item);

        if (
            expected !== actual &&
            !(expected === 'number' && actual === 'integer')
        ) {
            errors.push(
                key + ': ootasin ' +
                expected + ', sain ' + actual
            );
        }
    }

    return errors;
}

export function checkResponse(
    contract,
    path,
    method,
    code,
    body,
    headers = {}
) {
    const operation =
        contract.paths[path]?.[method.toLowerCase()];

    if (!operation) {
        return [
            'lepingus ei ole: ' +
            method.toUpperCase() + ' ' + path
        ];
    }

    const response = operation.responses[code];

    if (!response) {
        return [
            'lepingus ei ole vastust ' +
            code + ' teele ' +
            method.toUpperCase() + ' ' + path
        ];
    }

    const errors = checkSchema(
        contract,
        response.schema,
        body
    );

    for (const header of response.headers ?? []) {
        const present = Object.entries(headers).some(
            ([key, value]) =>
                key.toLowerCase() === header.toLowerCase() &&
                value != null &&
                value !== ''
        );

        if (!present) {
            errors.push('puudub nõutud päis: ' + header);
        }
    }

    return errors;
}

export function createMock(contract, examples = {}) {
    return (method, path) => {
        const operation =
            contract.paths[path]?.[method.toLowerCase()];

        if (!operation) {
            return {
                code: 404,
                headers: {},
                body: {
                    err: 'Ei ole',
                    code: 'NOT_FOUND'
                }
            };
        }

        const code = Number(
            Object.keys(operation.responses)[0]
        );

        const response = operation.responses[code];

        const schema = contract.schemas[response.schema];

        const defaults = {
            integer: 1,
            number: 1,
            string: 'example',
            array: [],
            object: {}
        };

        const generated = Object.fromEntries(
            schema.required.map(key => [
                key,
                defaults[schema.fields[key]]
            ])
        );

        const body = structuredClone(
            examples[response.schema] ?? generated
        );

        const headers = {};

        for (const key of response.headers ?? []) {
            if (key === 'Location') {
                headers[key] = '/api/orders/' + body.id;
            }
        }

        return {
            code,
            headers,
            body
        };
    };
}

export function changeKind(
    where,
    action,
    required = false
) {
    if (
        where === 'type' ||
        action === 'update' ||
        action === 'remove' ||
        (
            where === 'request' &&
            action === 'add' &&
            required
        )
    ) {
        return 'BREAKING';
    }

    return 'safe';
}

export function compareContracts(a, b) {
    const changes = [];

    const requestSchemas = new Set(
        Object.values(b.paths).flatMap(path =>
            Object.values(path)
                .map(op => op.requestBody?.schema)
                .filter(Boolean)
        )
    );

    for (const [name, old] of Object.entries(a.schemas)) {
        const next = b.schemas[name] ?? {
            fields: {},
            required: []
        };

        const where = requestSchemas.has(name)
            ? 'request'
            : 'response';

        const fields = new Set([
            ...Object.keys(old.fields),
            ...Object.keys(next.fields)
        ]);

        for (const field of fields) {
            let action;
            let kind;

            if (!Object.hasOwn(next.fields, field)) {
                action = 'remove';
                kind = changeKind(where, action);

            } else if (!Object.hasOwn(old.fields, field)) {
                action = 'add';

                kind = changeKind(
                    where,
                    action,
                    next.required.includes(field)
                );

            } else if (old.fields[field] !== next.fields[field]) {
                action = 'update';
                kind = 'BREAKING';

            } else if (
                old.required.includes(field) !==
                next.required.includes(field)
            ) {
                action = 'required';

                kind = (
                    where === 'request' &&
                    next.required.includes(field)
                ) || (
                    where === 'response' &&
                    !next.required.includes(field)
                )
                    ? 'BREAKING'
                    : 'safe';
            }

            if (action) {
                changes.push({
                    schema: name,
                    field,
                    action,
                    kind
                });
            }
        }
    }

    return changes;
}