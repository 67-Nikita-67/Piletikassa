export { SDK, ADMIN_RULE } from '../materials/sdk-table.js';
export { SPARK } from '../materials/spark-plan.js';

export const DOES_IT = [
    'Autentimine',
    'Andmebaas',
    'Failide hoidla',
    'Majutus',
    'Pilvefunktsioonid'
];

export const PAYS = [
    'Sõltuvus platvormist',
    'Õigused kirjutatakse REEGLIKEELES',
    'Hind sõltub LUGEMISTE arvust',
    'Piiratud serveri kontroll',
    'Platvormi vahetamine nõuab koodi muutmist'
];

export function suitableSdk({ where }) {
    return where === 'browser' ? 'client' : 'admin';
}

export function readsPerDay({
    listenerCount,
    docCount,
    changesPerHourPerDoc
}) {
    const first = listenerCount * docCount;

    const updates =
        first * changesPerHourPerDoc * 24;

    return {
        first,
        updates,
        total: first + updates
    };
}

export function fitsSpark(reads) {
    return Number.isFinite(reads)
        && reads >= 0
        && reads <= 50000;
}

export const ADMIN_TRAP =
    'Kontrollimata dokumendi ID võib põhjustada IDOR vea';

export const WHERE_IT_WENT = {
    'routes (C06)': 'Firebase SDK päringud',

    'REST (C07)': 'Platvormi andmeoperatsioonid',

    'realtime (C08)': 'Firestore kuulajad',

    'database (C09-C10)': 'Firestore dokumendid ja indeksid',

    'permissions and IDOR (C11 Ex5)':
        'Turvareeglid, kuid võimalik on SAMA viga',

    'rate limiting (C12 Ex4)':
        'Platvormi tehnilised kvoodid, MITTE sinu kood; rakenduse piirangud tuleb vajadusel ise lisada'
};

export function makeAdminGuard({ adminDb }) {
    const missing = () => ({
        ok: false,
        code: 404
    });

    function reference(collectionName, id) {
        if (collectionName !== 'orders' ||
            typeof id !== 'string' ||
            !id ||
            id.includes('/')) {
            return null;
        }

        return adminDb.collection(collectionName).doc(id);
    }

    function permitted(data, askerUid, askerRole) {
        return Boolean(askerUid)
            && (
                askerRole === 'admin'
                || data.userId === askerUid
            );
    }

    async function read({
        collectionName,
        id,
        askerUid,
        askerRole = 'user'
    }) {
        const ref = reference(collectionName, id);

        if (!ref) return missing();

        const snapshot = await ref.get();

        if (!snapshot.exists ||
            !permitted(snapshot.data(), askerUid, askerRole)) {
            return missing();
        }

        return {
            ok: true,
            code: 200,
            data: snapshot.data()
        };
    }

    async function modify({
        collectionName,
        id,
        askerUid,
        askerRole = 'user',
        change,
        allowedFields = ['seats']
    }) {
        const ref = reference(collectionName, id);

        if (!ref) return missing();

        return adminDb.runTransaction(async tx => {
            const snapshot = await tx.get(ref);

            if (!snapshot.exists ||
                !permitted(snapshot.data(), askerUid, askerRole)) {
                return missing();
            }

            const fields = Object.keys(change);

            const denied = fields.filter(
                field => field !== 'seats'
                    || !allowedFields.includes(field)
            );

            if (denied.length > 0) {
                return {
                    ok: false,
                    code: 400,
                    denied
                };
            }

            if (
                !Number.isInteger(change.seats)
                || change.seats < 1
                || change.seats > 500
            ) {
                return {
                    ok: false,
                    code: 400
                };
            }

            tx.update(ref, change);

            return {
                ok: true,
                code: 200
            };
        });
    }

    return { read, modify };
}