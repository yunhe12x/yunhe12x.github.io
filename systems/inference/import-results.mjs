// Run from this checkout with the Wavefill checkout beside the homepage repo.
// Only elapsed times and microbenchmarks are published.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const results = new URL('../../../wavefill/docs/wavefill/results/', import.meta.url);
const read = file => readFileSync(new URL(file, results),'utf8');
const kernels = read('agent_append_attention.txt').split('kv=bf16')[1].split('kv=int8')[0]
  .split(/\r?\n/).map(row => row.trim().split(/\s+/).map(Number));
const engines = {Wavefill:'wavefill',NInfer:'ninfer',vLLM:'vllm',SGLang:'sglang'};
const data = {};
for(const n of [128,512,4096]){
  const matches = kernels.filter(([w,c])=>w===n && c===65536);
  assert.equal(matches.length,1);
  const [, ,before,after] = matches[0];
  assert(before>0 && after>0);
  const times = {};
  for(const [label,key] of Object.entries(engines)) {
    const raw = JSON.parse(read('engine-compare/'+key+'.json'));
    const trials = raw.turns.filter(t => t.history===65536 && t.delta===n).sort((a,b) => a.turn-b.turn);
    assert.deepEqual(trials.map(t=>t.turn),[0,1,2]);
    assert(trials.every(t=>t.seconds>0));
    times[label] = trials.map(t=> Number((t.seconds*1000).toFixed(6)));
  }
  data[n] = { kernelUs:[before,after], timesMs:times };
}
const source = '// Generated from Wavefill BF16 KV records by import-results.mjs.\nconst measurements = '+JSON.stringify(data,null,2)+';\n';
const output = new URL('measurements.js',import.meta.url);
if (process.argv.includes('--check')) assert.equal(readFileSync(output,'utf8').replaceAll('\r\n','\n'),source);
else writeFileSync(output,source);
