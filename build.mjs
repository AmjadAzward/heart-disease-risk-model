import { cpSync, rmSync, readFileSync } from 'node:fs';

const metrics = JSON.parse(readFileSync('results/metrics.json'));
if (metrics.kind !== 'heart') throw Error('Restore heart results before publishing this dashboard.');
rmSync('dist', { recursive: true, force: true });
cpSync('dashboard', 'dist', { recursive: true });
for (const file of ['results', 'Report.pdf', 'Report.docx']) {
  cpSync(file, 'dist/' + file, { recursive: true });
}
