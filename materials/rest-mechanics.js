export function applyPut(
    existing,
    body,
    { defaults = {} } = {}
) {
    return {
        ...defaults,
        ...body,
        id: existing.id
    };
}

export function applyPatch(existing, body) {
    return {
        ...existing,
        ...body,
        id: existing.id
    };
}

export function inputCode(jsonOk, validationOk) {
    if (!jsonOk) {
        return 400;
    }

    if (!validationOk) {
        return 422;
    }

    return null;
}

export function wrongMethod(res, allowed) {
    return res.status(405)
        .set('Allow', allowed.join(', '))
        .json({
            err: 'Meetod ei ole lubatud',
            allowed
        });
}