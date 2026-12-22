// Card 94: the purl stitch in four steps (drawing shared with card 93: lib/knit-steps.mjs).
import { knitSteps } from '../lib/knit-steps.mjs';

process.stdout.write(knitSteps({
  purl: true,
  captions: ['insert', 'wrap the yarn', 'push out the back', 'slip off'],
  title: 'Purl stitch in four steps: insert the right needle from right to left into the front of the stitch, wrap the yarn, push the loop out the back, and slip the old stitch off; the old loop shows as a bump.',
}));
