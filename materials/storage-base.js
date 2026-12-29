export function storageRules(eventImageRules) {
    return `
rules_version = '2';

service firebase.storage {
    match /b/{bucket}/o {

        function isImage() {
            return request.resource.size < 2 * 1024 * 1024
                && request.resource.contentType
                    .matches('image/(png|jpeg|webp)');
        }

        ${eventImageRules}

        match /users/{uid}/{file} {
            allow read, write:
                if request.auth != null
                && request.auth.uid == uid;
        }

        match /{allPaths=**} {
            allow read, write: if false;
        }
    }
}
`;
}