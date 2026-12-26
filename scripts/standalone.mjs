import { readFileSync as read, writeFileSync } from 'node:fs'
let html = read('dist/index.html', 'utf8')
const inline = (name) => read('dist/' + name, 'utf8')
let code = ''
html = html
  .replace(/<script [^>]*src="([^"]+)"[^>]*><\/script>/, (_, path) => {
    code = inline(path)
    return ''
  })
  .replace(/<link [^>]*href="([^"]+\.css)"[^>]*>/, (_, path) => '<style>' + inline(path) + '</style>')
if (!code || !html.includes('data:image/webp') || !html.includes('data:font'))
  throw Error('Missing bundled assets')
const credits = ['Cinzel', 'Barlow'].map((name) => read('docs/OFL-' + name + '.txt', 'utf8')).join('\n')
html = html.replace(
  '</head>',
  () => '<script type="text/plain" id="font-licenses">' + credits + '</script></head>',
)
writeFileSync(
  'dist/ORB-x-ABYSS-0.2.html',
  html.replace(
    '</body>',
    () => '<script type="module">' + code.replace(/<\/script/gi, '<\\/script') + '</script></body>',
  ),
)
