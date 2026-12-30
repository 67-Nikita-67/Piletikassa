export const NAIVE = `FROM node:22
WORKDIR /app
COPY . .
RUN npm install
EXPOSE 3000
CMD ["node", "server.js"]
`;

export const NAIVE_FLAWS = [
    'Suur baaskujutis',
    'Kood kopeeritakse enne sõltuvusi',
    'npm install ei taga sama lukustatud ehitust',
    'Käituskujutises on arendussõltuvused'
];

export const MULTISTAGE = `FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY server.js ./
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/dist/server.cjs ./
USER node
EXPOSE 3000
CMD ["node", "server.cjs"]
`;

export function layerOrder(steps) {
    const dependencies = steps.findIndex(
        line => /^\s*RUN\s+npm (ci|install)/i.test(line)
    );

    const code = steps.findIndex(
        line => /^\s*COPY\s+(\.\s+\.\s*$|server\.js\b)/i.test(line)
    );

    const ok =
        dependencies >= 0 &&
        code >= 0 &&
        dependencies < code;

    return {
        ok,
        reason: ok
            ? 'Järjekord on õige'
            : 'Kood enne paigaldust tühistab vahemälu'
    };
}

export function buildTime({
    installS,
    copyS,
    codeChange,
    orderOk
}) {
    if (!codeChange) {
        return { seconds: 0 };
    }

    return {
        seconds: orderOk
            ? copyS
            : installS + copyS
    };
}

export const DOCKERIGNORE = [
    'node_modules',
    '.git',
    '*.log',
    'dist',
    '.env',
    '.env.*'
];

export function contextSize(
    files,
    ignore = DOCKERIGNORE
) {
    const excluded = file => {
        const path = file.path.replaceAll('\\', '/');

        return ignore.some(pattern => {
            if (pattern === '*.log') {
                return path.endsWith('.log');
            }

            if (pattern === '.env.*') {
                return path.startsWith('.env.');
            }

            return path === pattern ||
                path.startsWith(pattern + '/');
        });
    };

    const allBytes = files.reduce(
        (sum, file) => sum + file.bytes, 0
    );

    const included = files.filter(
        file => !excluded(file)
    );

    const bytes = included.reduce(
        (sum, file) => sum + file.bytes, 0
    );

    return {
        bytes,
        fileCount: included.length,
        excluded: files.length - included.length,
        savedBytes: allBytes - bytes
    };
}

export const CI_VS_INSTALL = {
    'npm ci': {
        repeatable: true,
        lockFile: 'nõutud'
    },

    'npm install': {
        repeatable: false,
        lockFile: 'võib muutuda'
    }
};

export function isRepeatable({
    lockFileExists,
    cmd
}) {
    const repeatable =
        lockFileExists && cmd === 'npm ci';

    return {
        repeatable,
        reason: repeatable
            ? 'Lukustatud sõltuvused'
            : 'Sõltuvuste versioonid võivad muutuda juhuslikult'
    };
}