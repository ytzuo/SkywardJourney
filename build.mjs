import { readFileSync, writeFileSync } from 'node:fs'
const license = readFileSync('node_modules/three/LICENSE', 'utf8')
const html = readFileSync('dist/index.html', 'utf8').replace(
  '<head>',
  '<head>\n<!-- Three.js\n' + license + '-->',
)
writeFileSync('dist/index.html', html)
const result = html
  .replace(
    /<script[^>]+src="([^"]+)"[^>]*><\/script>/,
    (_, path) =>
      '<script type="module">' +
      readFileSync('dist/' + path, 'utf8')
        .replace(/"([\w-]+\.wav)"/g, (_, file) =>
          '"data:audio/wav;base64,' + readFileSync('dist/assets/' + file).toString('base64') + '"',
        )
        .replaceAll('</script>', '<\\/script>') +
      '</script>',
  )
  .replace(
    /<link rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/,
    (_, path) => '<style>' + readFileSync('dist/' + path, 'utf8') + '</style>',
  )
if (!result.includes('<style>') || !result.includes('<script type="module">') || result.includes('./assets/') || result.includes('.wav"'))
  throw Error('Failed to inline game assets')
writeFileSync('dist/Skyward.html', result)
