import crypto from "node:crypto";

export const RP_ID = "piletikassa.ee";

export const ORIGIN =
    "https://piletikassa.ee";

export function makeClock(start = Date.now()) {
    let current = start;

    return {
        now: () => current,

        next(ms) {
            current += ms;
            return current;
        }
    };
}

export function makeAuthenticator({
    rpId = RP_ID,
    origin = ORIGIN
} = {}) {
    const { privateKey, publicKey } =
        crypto.generateKeyPairSync("ec", {
            namedCurve: "P-256"
        });

    const publicPem = publicKey.export({
        type: "spki",
        format: "pem"
    });

    let counter = 0;

    function authData({
        up = true,
        uv = true,
        wrongRpId = null
    } = {}) {
        const domainHash = crypto
            .createHash("sha256")
            .update(wrongRpId ?? rpId)
            .digest();

        const flags = Buffer.from([
            (up ? 1 : 0) |
            (uv ? 4 : 0)
        ]);

        const count = Buffer.alloc(4);

        count.writeUInt32BE(counter);

        return Buffer.concat([
            domainHash,
            flags,
            count
        ]);
    }

    function clientData(
        type,
        challenge,
        wrongOrigin
    ) {
        return Buffer.from(
            JSON.stringify({
                type,
                challenge,
                origin: wrongOrigin ?? origin,
                crossOrigin: false
            })
        );
    }

    return {
        publicKey: publicPem,

        register(challenge, options = {}) {
            counter++;

            return {
                clientDataJSON: clientData(
                    "webauthn.create",
                    challenge,
                    options.wrongOrigin
                ),

                authData: authData(options),
                publicKey: publicPem
            };
        },

        signIn(challenge, options = {}) {
            if (!options.dontGrowCounter) {
                counter++;
            }

            const cd = clientData(
                "webauthn.get",
                challenge,
                options.wrongOrigin
            );

            const ad = authData(options);

            const message = Buffer.concat([
                ad,

                crypto.createHash("sha256")
                    .update(cd)
                    .digest()
            ]);

            const signature = options.breakSignature
                ? crypto.randomBytes(70)
                : crypto.sign(
                    "sha256",
                    message,
                    privateKey
                );

            return {
                clientDataJSON: cd,
                authData: ad,
                signature
            };
        },

        counterState() {
            return counter;
        }
    };
}
