import { createCheck } from './c12-check.js';
import * as R from '../cloud/resources.js';

const { on, finish } = createCheck();

console.log('Tudengikonto:');
console.table(R.STUDENT_ACCOUNT);

on(
    'card',
    R.STUDENT_ACCOUNT.card.includes('EI OLE'),
    true
);

on(
    'credit',
    R.STUDENT_ACCOUNT.atEnd.includes('PEATUVAD'),
    true
);

const resources = [
    { name: 'app-piletikassa-prod-neu' },
    { name: 'stpiletikassaprodneu' },
    { name: 'kv-piletikassa-prod-neu' },
    { name: 'mysql-piletikassa-prod' },
    { name: 'appi-piletikassa-prod' }
];

const manual = R.makeGroup(resources);

const manualLeft = manual.deleteOneByOne(
    resources.slice(0, 4).map(r => r.name)
);

const group = R.makeGroup(resources);

const groupLeft = group.deleteGroup();

console.log('Ressursside kustutamine (mudel):');

console.table([
    {
        method: 'manual',
        remaining: manualLeft.length,
        names: manualLeft.join(', ')
    },
    {
        method: 'group',
        remaining: groupLeft.length,
        names: groupLeft.join(', ')
    }
]);

on('manual', manualLeft.length, 1);

on(
    'forgotten resource',
    manualLeft[0],
    'appi-piletikassa-prod'
);

on('group', groupLeft.length, 0);
on('count', group.aliveCount(), 0);

const cases = [
    ['storageAccount', 'stpiletikassaprodneu', true],
    ['storageAccount', 'st-piletikassa-prod', false],
    ['storageAccount', 'STPiletikassa', false],
    ['storageAccount', 'st', false],
    ['storageAccount', 'st' + 'a'.repeat(30), false],
    ['resourceGroup', 'rg-piletikassa-prod-neu', true],
    ['webApp', 'app-piletikassa-prod-neu', true],
    ['webApp', 'app-piletikassa-', false],
    ['keyVault', 'kv-piletikassa-prod-neu', true]
];

const results = cases.map(([type, name, expected]) => {
    const result = R.checkName(type, name);

    on(name, result.ok, expected);

    return {
        type,
        name,
        expected,
        actual: result.ok,
        errors: result.errors.join(', ')
    };
});

console.log('Nimekontroll:');
console.table(results);

console.log(
    'Läbis:',
    results.filter(r => r.actual).length
);

console.log(
    'Ei läbinud:',
    results.filter(r => !r.actual).length
);

const storage = R.makeName({
    type: 'storageAccount',
    project: 'piletikassa',
    env: 'prod',
    region: 'north-europe'
});

const app = R.makeName({
    type: 'webApp',
    project: 'piletikassa',
    env: 'prod',
    region: 'north-europe'
});

console.log('Nimegeneraator:');
console.table({
    storage: storage.name,
    app: app.name
});

on('storage name', storage.name, 'stpiletikassaprodneu');

on(
    'app name',
    app.name,
    'app-piletikassa-prod-neu'
);

on('both valid', storage.ok && app.ok, true);

const registry = R.makeRegistry([
    'stpiletikassaprodneu'
]);

const occupied = registry.attempt(
    'stpiletikassaprodneu'
);

const available = registry.attempt(
    'stpiletikassatestneu'
);

const repeated = registry.attempt(
    'stpiletikassatestneu'
);

console.log('Nimeregister:');

console.table({
    occupied: occupied.free,
    available: available.free,
    repeated: repeated.free
});

on('occupied', occupied.free, false);
on('available', available.free, true);
on('repeated', repeated.free, false);

const commands = [
    R.azCmd('group', {
        group: 'rg-piletikassa-test',
        region: 'northeurope'
    }),

    R.azCmd('storage', {
        name: 'stpiletikassatestneu',
        group: 'rg-piletikassa-test',
        region: 'northeurope'
    }),

    R.azCmd('webapp', {
        name: 'app-piletikassa-test',
        group: 'rg-piletikassa-test',
        plan: 'plan-piletikassa-test'
    }),

    R.azCmd('settings', {
        name: 'app-piletikassa-test',
        group: 'rg-piletikassa-test'
    }),

    R.azCmd('remove', {
        group: 'rg-piletikassa-test'
    })
];

console.log('Azure CLI käsud (ei käivitata):');

commands.forEach(command => {
    console.log(command);
});

on('location', commands[0].includes('--location'), true);
on('storage sku', commands[1].includes('Standard_LRS'), true);
on('settings file', commands[3].includes('@secret'), true);
on('cleanup', commands[4].includes('az group delete'), true);

finish();