import { findAdmonitionBlocks } from '../shared/src/admonition.js';

const md = `
??? note "Title"
    \`\`\`cpp
    int main() {
        return 0;
    }
    \`\`\`
`;
const blocks = findAdmonitionBlocks(md);
console.log('Original blocks:', blocks.length, 'content length:', blocks[0]?.content.length);

const md2 = `
??? note "Title"
    \`\`\`cpp
    int main() {

        return 0;
    }
    \`\`\`
`;
const blocks2 = findAdmonitionBlocks(md2);
console.log('With empty line blocks:', blocks2.length, 'content length:', blocks2[0]?.content.length);

const md3 = `
??? note "Title"
    \`\`\`cpp
    int main() {
  
        return 0;
    }
    \`\`\`
`;
const blocks3 = findAdmonitionBlocks(md3);
console.log('With 2-space line blocks:', blocks3.length, 'content length:', blocks3[0]?.content.length);
