export function zodFields(error) {
    const fields = {};

    for (const issue of error.issues) {
        const route = issue.path.join('.') || '_';

        if (!Object.hasOwn(fields, route)) {
            fields[route] = issue.message;
        }
    }

    return fields;
}