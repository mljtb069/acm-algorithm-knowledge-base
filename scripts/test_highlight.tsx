import fs from 'fs';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { MarkdownRenderer } from '../client/src/components/preview/MarkdownRenderer.js';

const md = `??? example "Test"
    \`\`\`cpp
    int main() {}
    \`\`\`
`;
const html = renderToString(React.createElement(MarkdownRenderer, { content: md }));
console.log(html);
