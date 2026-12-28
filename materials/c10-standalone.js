import { MongoClient } from "mongodb";

const url = "mongodb://127.0.0.1:27020";

const variants = [
    {
        name: "Default",
        url,
        options: {}
    },

    {
        name: "retryWrites=false URL",
        url: url + "/?retryWrites=false",
        options: {}
    },

    {
        name: "retryWrites=false options",
        url,

        options: {
            retryWrites: false
        }
    }
];

for (const variant of variants) {
    const client = new MongoClient(
        variant.url,

        {
            ...variant.options,
            serverSelectionTimeoutMS: 3000
        }
    );

    let session;

    try {
        await client.connect();

        session = client.startSession();

        await session.withTransaction(async () => {
            await client
                .db("piletikassa_c10_standalone")
                .collection("trial")
                .insertOne(
                    {
                        test: true
                    },
                    { session }
                );
        });

        console.log(variant.name, "PASSED");

    } catch (error) {
        console.log(variant.name);
        console.log(error.message);

    } finally {
        if (session) {
            await session.endSession();
        }

        await client.close();
    }
}
