import {mkdir, writeFile} from 'node:fs/promises';
import {voyage} from '../test/voyage.ts';

const seeds = Array.from({length: 30}, (_, i) => 133 * i + 19);
const report = {seeds, styles: {}};

function median(numbers) {
  const values = numbers.slice().sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  return values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
}

for (const style of ['direct', 'weave', 'chime']) {
  const runs = seeds.map((seed, index) => {
    const east = index % 2 === 0;
    const {r} = voyage(seed, style, east);
    return {
      seed, firstOuterCourt: east ? 'orchard' : 'archive', outcome: r.phase,
      seconds: Number(r.time.toFixed(2)), vitality: r.player.hp,
      casts: r.player.casts, crossBearingHits: r.crossings ?? 0, etchings: r.perks,
    };
  });
  const wins = runs.filter(r => r.outcome === 'won');
  report.styles[style] = {
    victories: wins.length, medianSecondsOnVictory: wins.length ? median(wins.map(r => r.seconds)) : null,
    medianFinalVitality: median(runs.map(r => r.vitality)),
    medianCrossBearingHits: median(runs.map(r => r.crossBearingHits)), runs,
  };
}
await mkdir('artifacts', {recursive: true});
await writeFile('artifacts/balance.json', JSON.stringify(report, null, 2) + '\n');
for (const [style, result] of Object.entries(report.styles)) {
  console.log(style, JSON.stringify({...result, runs: result.runs.length}));
}
