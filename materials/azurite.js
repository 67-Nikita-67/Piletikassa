import {
    BlobServiceClient,
    StorageSharedKeyCredential,
    generateBlobSASQueryParameters,
    BlobSASPermissions
} from '@azure/storage-blob';

export const ACCOUNT = 'devstoreaccount1';

export const KEY =
    'Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw==';

export const ENDPOINT =
    `http://127.0.0.1:10000/${ACCOUNT}`;

export const CONNECTION_STRING =
    `DefaultEndpointsProtocol=http;AccountName=${ACCOUNT};AccountKey=${KEY};BlobEndpoint=${ENDPOINT};`;

const credential = new StorageSharedKeyCredential(
    ACCOUNT,
    KEY
);

export function makeService() {
    return BlobServiceClient.fromConnectionString(
        CONNECTION_STRING
    );
}

export function sasLink({
    container,
    blob,
    minutes = 5,
    permissions = 'r',
    from = new Date()
}) {
    const query = generateBlobSASQueryParameters({
        containerName: container,
        blobName: blob,

        permissions: BlobSASPermissions.parse(
            permissions
        ),

        startsOn: new Date(
            from.getTime() - 60000
        ),

        expiresOn: new Date(
            from.getTime() + minutes * 60000
        )

    }, credential).toString();

    return `${ENDPOINT}/${container}/${blob}?${query}`;
}