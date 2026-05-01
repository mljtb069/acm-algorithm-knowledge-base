import fs from 'fs';
const md = fs.readFileSync('Test/basis.md', 'utf-8');
const invisibles = [];
for (let i = 0; i < md.length; i++) {
  const code = md.charCodeAt(i);
  // zero-width space, zero-width non-joiner, etc.
  if (code === 0x200B || code === 0x200C || code === 0x200D || code === 0xFEFF || code === 0x2028) {
    invisibles.push({ code: code.toString(16), index: i });
  }
}
console.log('Invisibles:', invisibles);
