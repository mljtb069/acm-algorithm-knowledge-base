import { cleanOIwikiContent } from '../shared/src/oiwikiCleaner.js';

const test = `author: cesonic, Enter-tainer

real content with --8<-- "test.cpp" in code

???+ note "Note"
    1,3 两条可推广到无限维线性空间中
`;

const cleaned = cleanOIwikiContent(test);
console.log('Stripped frontmatter:', !cleaned.startsWith('author:'));
console.log('No snippets:', !cleaned.includes('--8<--'));
console.log('First 100 chars:', cleaned.slice(0, 100));
console.log('Has admonition:', cleaned.includes('???+ note'));
