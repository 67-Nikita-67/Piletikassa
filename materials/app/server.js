import express from 'express';

const app = express();

const version = process.env.VERSION ?? 'v0';

app.get('/', (req, res) => {
    res.send(`Piletikassa ${version}`);
});

app.get('/health', (req, res) => {
    res.json({
        state: 'ok',
        version,
        env: process.env.NODE_ENV ?? 'development'
    });
});

app.get('/settings', (req, res) => {
    res.json({
        database: Boolean(process.env.DB_URL),
        secret: Boolean(process.env.SESSION_SECRET)
    });
});

const port = Number(process.env.PORT ?? 3000);

app.listen(port, '0.0.0.0', () => {
    console.log(`Server töötab pordil ${port}`);
});
