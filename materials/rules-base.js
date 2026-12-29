export function ticketsRules(eventRules) {
    return `
rules_version = '2';

service cloud.firestore {
    match /databases/{db}/documents {

        function signedIn() {
            return request.auth != null;
        }

        function owner(uid) {
            return signedIn() && request.auth.uid == uid;
        }

        function isAdmin() {
            return signedIn()
                && request.auth.token.get('role', '') == 'admin';
        }

        match /users/{uid} {
            allow read, write: if owner(uid);
        }

        match /orders/{id} {
            allow read: if owner(resource.data.userId);

            allow create:
                if owner(request.resource.data.userId)
                && request.resource.data.get('state', 'pending') == 'pending';

            allow update, delete: if false;
        }

        ${eventRules}
    }
}
`;
}