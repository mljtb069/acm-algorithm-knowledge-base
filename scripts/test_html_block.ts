import fs from 'fs';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import rehypeHighlight from 'rehype-highlight';
import rehypeStringify from 'rehype-stringify';

const processor = unified()
  .use(remarkParse)
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeRaw)
  .use(rehypeHighlight)
  .use(rehypeStringify);

const html = `<details>
<summary>Title</summary>
<div style="margin-top:8px;"><pre><code class="language-cpp">int main() {

    return 0;
}
</code></pre>
</div>
</details>`.replace(/\n/g, '&#10;');

console.log(processor.processSync(html).toString());
