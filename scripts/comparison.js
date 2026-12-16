// Keep the two captures unmodified. Only the width of the top view changes.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'

const scenes={
  twilight:'薄暮の映り込み',dusk:'夕暮れ',dawn:'朝',noon:'昼',night:'夜',moonlight:'夜の映り込み',low:'朝のローアングル',
  blossom:'桜の枝',cherry:'桜の接写',maple:'楓',pine:'松',cedar:'杉',bark:'幹と樹皮',
  tram:'朝日電気軌道',shops:'夜の商店街',glass:'ガラスの肩',reflection:'低い視点',
  east:'東側',north:'背面',west:'西側',mobile:'縦画面'
}
const items=Object.entries(scenes).map(([key,title])=>[title,...['original','refined'].map(dir=>
  'data:image/jpeg;base64,'+readFileSync('screenshots/'+dir+'/'+key+'.jpg').toString('base64'))])
mkdirSync('dist',{recursive:true})
writeFileSync('dist/comparison.html',`<!doctype html>
<html lang="ja">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>WORLD IN A BOTTLE ｜ 修正前後の比較</title>
<style>
*{box-sizing:border-box}
body{background:#101313;color:#f7eee0;margin:0;text-align:center;font:15px "Yu Mincho",serif}
main{padding:2.8vh 16px;max-width:1400px;margin:auto}
h1{margin:0 0 1.6vh;letter-spacing:.21em;font-size:clamp(14px,3vw,22px);font-weight:normal}
figure{position:relative;margin:0 auto;max-height:68dvh;max-width:100%;width:90.65dvh;aspect-ratio:4/3;background:#111}
figure.tall{aspect-ratio:390/844;width:31.42dvh}
img{display:block;position:absolute;width:100%;height:100%;inset:0;object-fit:contain}
#before{clip-path:inset(0 calc(100% - var(--split)) 0 0)}
#divider{position:absolute;top:0;height:100%;left:var(--split);border-left:2px solid #ffeace;filter:drop-shadow(0 0 4px #131010a0)}
#divider:after{content:'‹  ›';white-space:pre;position:absolute;top:50%;left:-20px;background:#12110eaa;color:white;border:1px solid #ffeace;width:36px;line-height:36px;font-size:20px;border-radius:50%}
input{position:absolute;inset:0;margin:0;width:100%;height:100%;cursor:ew-resize;opacity:0;touch-action:pan-y}
figure:focus-within{outline:1px solid #d0a873;outline-offset:4px}
button,select{color:#f7eee0;background:#161919;padding:.6em;border-radius:5px;border:1px solid #f2d7a544;font:inherit;cursor:pointer}
button{min-width:40px}
label,nav{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap}
nav{margin:1.4vh 0;color:#eec295}
label{font-size:13px;letter-spacing:.12em;margin:1.2vh auto;color:#c6b9a4}
label button{font-size:13px}
small{color:#beb5a9;line-height:1.65}
</style>
<main>
<h1>WORLD IN A BOTTLE</h1>
<nav><button id="prev" aria-label="前の写真">‹</button><select id="title" aria-label="比較する場面"></select><button id="next" aria-label="次の写真">›</button></nav>
<figure style="--split:50%">
  <img id="after" alt="修正後"><img id="before" alt="修正前">
  <div id="divider"></div><input id="range" type="range" min="0" max="100" value="50" aria-label="修正前の表示範囲">
</figure>
<label><button data-pos="100">修正前</button><button data-pos="50">比較</button><button data-pos="0">修正後</button></label>
<small>境界を左右に動かすと、左に修正前、右に修正後が見えます。<br>撮影時刻と視点を揃えたブラウザの描画です。</small>
</main>
<script>
const scenes=${JSON.stringify(items)}
const find=id=>document.getElementById(id)
const select=find('title'),range=find('range'),box=document.querySelector('figure')
scenes.forEach(([title],i)=>select.add(new Option(title,i)))
function show(i){
  i=(i+scenes.length)%scenes.length
  select.selectedIndex=i
  const [name,before,after]=scenes[i]
  box.classList.toggle('tall',name==='縦画面')
  find('before').src=before;find('after').src=after
}
function split(v){range.value=v;box.style.setProperty('--split',v+'%')}
select.onchange=()=>show(select.selectedIndex)
find('prev').onclick=()=>show(select.selectedIndex-1)
find('next').onclick=()=>show(select.selectedIndex+1)
range.oninput=()=>split(range.value)
document.querySelectorAll('[data-pos]').forEach(b=>b.onclick=()=>split(b.dataset.pos))
show(0)
</script></html>`)
