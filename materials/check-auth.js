import * as A from '../cloud/auth.js';

import {
    makeAdmin,
    makeClient,
    clearAll,
    closeAll
} from './firebase-emulator.js';

import {
    createUserWithEmailAndPassword,
    signInAnonymously
} from 'firebase/auth';

import { createCheck } from './c12-check.js';

const { on, finish } = createCheck();

try {
    await clearAll();

    const admin = makeAdmin();
    const client = makeClient();

    const result = await createUserWithEmailAndPassword(
        client.auth,
        'mari@example.com',
        'DemoPassword123'
    );

    const user = result.user;
    const token = await user.getIdToken();

    const parts = token.split('.');

    const decoded = JSON.parse(
        Buffer.from(parts[1], 'base64url').toString('utf8')
    );

    const verified = await admin.auth.verifyIdToken(token);

    console.log('ID-märk:');

    console.table({
        parts: parts.length,
        uidMatches: verified.uid === user.uid,
        email: decoded.email,
        provider: verified.firebase.sign_in_provider
    });

    on('Kolm osa', parts.length, 3);
    on('E-post', decoded.email, 'mari@example.com');
    on('UID', verified.uid, user.uid);

    let invalidRejected = false;

    try {
        await admin.auth.verifyIdToken('invalid.token.demo');
    } catch {
        invalidRejected = true;
    }

    on('Vale märk', invalidRejected, true);

    const middleware = A.makeAuth({
        adminAuth: admin.auth
    });

    async function makeRequest(value) {
        const req = {
            headers: value
                ? { authorization: `Bearer ${value}` }
                : {}
        };

        await middleware(req, {}, () => {});

        return req;
    }

    const normal = await makeRequest(token);
    const missing = await makeRequest(null);
    const invalid = await makeRequest('invalid.token.demo');

    on('Kasutaja', normal.user.id, user.uid);
    on('Vaikimisi roll', normal.user.role, 'user');
    on('Märgita', missing.user, null);
    on('Vale märk', invalid.user, null);
    on('Märgi viga', typeof invalid.authError, 'string');

    console.log('Vahevara:');

    console.table({
        normal: A.requireAccess(normal).code,
        noToken: A.requireAccess(missing).code,
        invalid: A.requireAccess(invalid).code,
        adminRequired: A.requireAccess(normal, {
            role: 'admin'
        }).code
    });

    on('Lubatud', A.requireAccess(normal).code, 200);
    on('Märgita 401', A.requireAccess(missing).code, 401);
    on('Vigane 401', A.requireAccess(invalid).code, 401);

    on('Vale roll', A.requireAccess(normal, {
        role: 'admin'
    }).code, 403);

    await A.setRole(admin.auth, user.uid, 'admin');

    const oldToken = await user.getIdToken();

    const oldContent = await admin.auth.verifyIdToken(oldToken);

    const freshToken = await user.getIdToken(true);

    const freshContent = await admin.auth.verifyIdToken(freshToken);

    console.log('VANAS märgis on roll:', oldContent.role ?? '(puudub)');
    console.log('UUES märgis on roll:', freshContent.role);

    on('Vana roll', oldContent.role, undefined);
    on('Uus roll', freshContent.role, 'admin');

    await admin.auth.setCustomUserClaims(user.uid, {
        role: 'user',
        favouriteColour: 'sinine'
    });

    await A.setRole(admin.auth, user.uid, 'admin');

    const claims = (
        await admin.auth.getUser(user.uid)
    ).customClaims;

    console.log('Nõuded pärast rolli vahetust:');
    console.table(claims);

    on('Admin', claims.role, 'admin');
    on('Värv säilis', claims.favouriteColour, 'sinine');

    for (const role of ['god', 'organizer']) {
        let rejected = false;

        try {
            await A.setRole(admin.auth, user.uid, role);
        } catch (error) {
            rejected = error instanceof RangeError;
        }

        on(role, rejected, true);
    }

    const anonymous = makeClient();

    const anon = await signInAnonymously(anonymous.auth);

    const anonToken = await anon.user.getIdToken();

    const anonInfo = await admin.auth.verifyIdToken(anonToken);

    const anonRequest = await makeRequest(anonToken);

    console.log('Anonüümne kasutaja:');

    console.table({
        uid: anonInfo.uid,
        provider: anonInfo.firebase.sign_in_provider,
        authenticated: Boolean(anonInfo.uid),
        strongEnough: A.isStrongEnough(anonInfo).ok,
        access: A.requireAccess(anonRequest).code
    });

    on('Anon UID', typeof anonInfo.uid, 'string');
    on('Anon pakkuja', anonInfo.firebase.sign_in_provider, 'anonymous');
    on('Anon nõrk', A.isStrongEnough(anonInfo).ok, false);
    on('Anon keeld', A.requireAccess(anonRequest).code, 403);

    const unverified = await makeRequest(
        await user.getIdToken(true)
    );

    on('Kinnitamata e-post', A.requireAccess(unverified, {
        requireEmailVerified: true
    }).code, 403);

    await admin.auth.updateUser(user.uid, {
        emailVerified: true
    });

    const confirmed = await makeRequest(
        await user.getIdToken(true)
    );

    on('Kinnitatud admin', A.requireAccess(confirmed, {
        role: 'admin',
        requireEmailVerified: true
    }).ok, true);

    console.log('Autentimise pakkujad:');
    console.table(A.PROVIDERS);

    on('Pakkujad', Object.keys(A.PROVIDERS).length, 5);
    on('Anon tee', A.ANON_PATH.length, 4);
    on('Nõuete maht', A.CLAIM_LIMITS.size.includes('1000'), true);

} finally {
    await closeAll();
}

finish();