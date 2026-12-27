import { zodFields } from './zod-fields.js';

export function validate(schema, from = 'body') {
    return (req, res, next) => {
        const result = schema.safeParse(req[from]);

        if (!result.success) {
            return res.status(422).json({
                err: 'Vigane sisend',
                code: 'INVALID_INPUT',
                fields: zodFields(result.error)
            });
        }

        if (from === 'query') {
            req.request = result.data;
        } else {
            req[from] = result.data;
        }

        return next();
    };
}