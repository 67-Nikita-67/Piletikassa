import {
    parentPort,
    workerData
} from 'node:worker_threads';

let sum = 0;

for (let i = 0; i < workerData.times; i++) {
    sum += Math.sqrt(i) % 7;
}

parentPort.postMessage(
    Math.round(sum)
);