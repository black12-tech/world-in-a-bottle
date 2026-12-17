import {build} from 'vite'
import fs from 'node:fs'
const result=await build({
  configFile:false,
  build:{assetsInlineLimit:Infinity,write:false,modulePreload:false,rollupOptions:{output:{inlineDynamicImports:true}}}
})
const read=path=>fs.readFileSync(path,'utf8')
const css=result.output.find(f=>f.fileName.endsWith('.css')).source
const js=result.output.find(f=>f.type==='chunk').code
const html=read('index.html')
  .replace('<link rel="stylesheet" href="./src/style.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="./src/main.js"></script>',()=>
    '<!--\n'+read('public/THREE-LICENSE.txt')+'-->\n<script type="module">'+js.replaceAll('</script>','<\\/script>')+'</script>')
fs.mkdirSync('dist',{recursive:true})
fs.writeFileSync('dist/world-in-a-bottle.html',html)
