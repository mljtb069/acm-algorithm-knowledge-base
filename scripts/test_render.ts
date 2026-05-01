import fs from 'fs';
import { findAdmonitionBlocks } from '../shared/src/admonition.js';

const md = fs.readFileSync('Test/basis.md', 'utf-8');
const blocks = findAdmonitionBlocks(md);
console.log('block 4 content:');
console.log(JSON.stringify(blocks[4].content));
