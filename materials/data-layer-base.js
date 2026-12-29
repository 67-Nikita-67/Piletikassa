import {
    collection,
    query,
    where,
    addDoc,
    getDocsFromServer
} from 'firebase/firestore';

export function myOrdersQuery(db, userId) {
    return query(
        collection(db, 'orders'),
        where('userId', '==', userId)
    );
}

export function makeOrderStore(db, { userId }) {
    return {
        async myOrders() {
            const snapshot = await getDocsFromServer(
                myOrdersQuery(db, userId)
            );

            return snapshot.docs.map(item => ({
                ...item.data(),
                id: item.id
            }));
        },

        async buy(eventId, seats) {
            if (!Number.isInteger(seats) || seats < 1 || seats > 500) {
                throw new Error('Vigane kohtade arv');
            }

            const result = await addDoc(
                collection(db, 'orders'),
                {
                    userId,
                    eventId,
                    seats,
                    state: 'pending'
                }
            );

            return result.id;
        }
    };
}