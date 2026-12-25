// Verbatim facts of a chapter: see bin/facts.
import fs from 'node:fs';
import { FlashcardsTree } from '../server/db.js';
import { compareFacts, factReport, parseFactList } from '../server/fact-list.js';

const [command, sourceArg, file] = process.argv.slice(2);
const usage = 'usage: bin/facts load|check "<source>" <list.md> | bin/facts report "<source>" [output.md]';
if (!['load', 'check', 'report'].includes(command) || !sourceArg || (command !== 'report' && !file)) {
  console.error(usage);
  process.exit(2);
}
const fc = new FlashcardsTree();
try {
  const source = fc.factSourceId(sourceArg, { create: command === 'load' });
  if (command === 'report') {
    const text = factReport(fc, source);
    if (file) { fs.writeFileSync(file, text); console.log(`written to ${file}`); } else console.log(text);
  } else {
    const { facts, corrections } = parseFactList(fs.readFileSync(file, 'utf8'));
    if (command === 'load') {
      const r = fc.addFacts(source, facts);
      console.log(`${r.added.length} added, ${r.known.length} already stored`);
    }
    const c = compareFacts(fc, source, facts);
    console.log(`${c.listed} facts in the list (and ${corrections.length} corrections, not from the source: ${corrections.join(', ') || 'none'}), ${c.stored} in the tree`);
    const show = (title, items) => console.log(`${items.length ? 'NO ' : 'ok '} ${title}${items.length ? `: ${items.length}\n     ${items.join(', ')}` : ''}`);
    show('every fact of the list is in the tree', c.missing);
    show('every fact has exactly the text of the list', c.different.map((d) => d.code));
    for (const d of c.different) console.log(`     ${d.code}\n       list: ${d.list}\n       tree: ${d.tree}`);
    show('no fact of the tree is absent from the list', c.not_in_list);
    show('every fact is on at least one card', c.on_no_card);
    if ([c.missing, c.different, c.not_in_list, c.on_no_card].some((x) => x.length)) process.exitCode = 1;
  }
} catch (e) {
  console.error(`${e.code || 'ERROR'}: ${e.message}`);
  process.exitCode = 1;
} finally {
  fc.close();
}
