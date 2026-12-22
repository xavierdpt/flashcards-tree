// Card 93: the knit stitch in four steps (drawing shared with card 94: lib/knit-steps.mjs).
import { knitSteps } from '../lib/knit-steps.mjs';

process.stdout.write(knitSteps({
  purl: false,
  captions: ['insert', 'wrap the yarn', 'pull through', 'slip off'],
  title: 'Knit stitch in four steps: insert the right needle from front to back through the stitch, wrap the yarn, pull a loop through, and slip the old stitch off; the new loop shows as a V.',
}));
