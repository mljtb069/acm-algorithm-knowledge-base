import fs from 'fs';
import { preprocessOIwiki } from '../client/src/utils/oiwikiPreprocessor.js';
import { preprocessContent } from '../client/src/utils/admonitionProcessor.js';

const md = fs.readFileSync('Test/basis.md', 'utf-8');
const processed = preprocessContent(preprocessOIwiki(md));
fs.writeFileSync('Test/basis_processed.md', processed);
console.log('Saved to Test/basis_processed.md');
