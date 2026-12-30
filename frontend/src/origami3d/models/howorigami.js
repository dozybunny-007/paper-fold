import { water, prelim, bird, kite, H, Q1, Q2 } from './figures.js'
import { ends } from './solids.js'

const list = []
export default list
function add(name, color, back, build, view = [12,15], up = 'color') {
  list.push({ name, color, back, build, view, up, thumb:'png', cat:'Figures', level:'Easy' })
}
const pair = fn => [-1,1].map(fn)
const sides = fn => [false,true].map(fn)
const row = y => [[-1,y],[1,y]]
const mid = [[0,-1],[0,1]]
const stand = p => p.pose('扶住底边，把作品立起来',86)
const tri = p => p.start('diamond').fold('把下角向上对折成三角形',...row(0),[0,-.8])
const arch = (p,text,deg) => p.lift(text,pair(s=>({a:mid[0],b:mid[1],m:[s*.2,0],deg})))
const eye = (x,y,r,c='#292438') => [[x,y,r,r,c],[x-r*.3,y+r*.32,r*.32,r*.32,'#ffffff']]
const gold = '#ffbf32'
const red = '#ef4058'
const open = (p,y,deg) => p.lift('把前后两层向外拉开，留出立体空间',
  sides(back=>({a:[-1,y],b:[1,y],m:[0,y+.12],n:1,deg,back})))

add('Waterbomb Base','#48b9e9','#b6edff',p=>{
  water(p)
  arch(p,'捏住顶点，沿中线把两边向后弯起',-38)
  stand(p)
},[38,30])
add('Square Base','#ae88ef','#e3d1ff',p=>{
  prelim(p)
  arch(p,'捏住上下两个角，轻轻弯起两翼',36)
  stand(p)
},[35,26])
add('Bird Base','#fa8564','#ffd399',p=>{
  bird(p)
  open(p,H,46)
  stand(p)
},[48,23])
add('Kite Base','#50c9b4','#ffe08a',p=>{
  kite(p)
  p.lift('把刚折好的两片斜边稍稍掀开',pair(s=>({a:[0,-1],b:[s*Q2,Q1],m:[s*.05,.2],n:1,deg:34})))
},[18,58])

add('Rabbit','#ffcdcf','#fff3e8',p=>{
  tri(p)
  p.fold('沿底边向上折出一条窄边',...row(.14),[0,.02])
  p.fold('把头顶的小尖角向下折',...row(.68),[0,.94])
  p.sym('从中点向上折起左右长耳朵',[-.1,.14],[-.57,.54],[-.78,.19])
  p.turn('翻到光滑的一面，让长耳朝上')
  p.back('把下巴的小尖角向后折',...row(.27),[0,.16])
  p.draw('画红眼睛、小鼻头和两瓣嘴唇',[...pair(s=>eye(s*.216,.45,.044,'#b62b47')).flat(),
    [0,.397,.04,.024,red],...pair(s=>[s*.036,.378,.039,.012,'#963846'])])
  p.lift('把两只耳朵轻轻向前弯起',[{a:[-1,.7],b:[1,.7],m:[.28,.86],deg:28}])
  stand(p)
})
add('Penguin','#334e81','#fff9ed',p=>{
  p.start('diamond')
  p.fold('把下角向上翻，露出白色肚皮',...row(-.38),[0,-.9])
  p.fold('把头顶向下翻成小尖嘴',...row(.55),[0,.92])
  p.draw('画上眼睛，用金黄色涂出小嘴',[...pair(s=>eye(.28*s,.32,.055)).flat(),[0,.19,.09,.068,gold]])
  p.lift('把两侧的尖角向下弯成小翅膀',pair(s=>({a:[s*.42,.58],b:[s*.64,-.36],m:[s*.9,0],deg:57})))
  stand(p)
})
add('Whale','#579adf','#ade8ff',p=>{
  kite(p)
  p.back('向后折去头顶的尖角',...row(.64),[0,.91])
  p.rot('把鲸鱼横过来，让尾尖朝右',90)
  p.back('沿中线合拢鲸鱼身体',...row(0),[0,.38])
  p.fold('把右端斜着向上翻，翘起尾巴',[.4,-.25],[.68,.25],[.9,0])
  p.draw('画上眼睛和弯弯的笑脸',[...eye(-.31,-.19,.066),...Array.from({length:9},(_,i)=>[-.56+i*.026,-.31+.003*(i-4)**2,.017,.012])])
  p.lift('把翘起的尾尖向外弯',[{a:[.18,.13],b:[.64,.13],m:[.34,.35],deg:51}])
  stand(p)
})
add('Goldfish','#ff823f','#f04332',p=>{
  tri(p)
  p.fold('把左下角向上斜折成鱼头',[-.21,0],[-.55,.45],[-.88,.04])
  p.back('把上角向后折圆鱼背',...row(.69),[0,.9])
  p.back('收起左端的小尖角，折出鱼嘴',[-.47,0],[-.47,1],[-.525,.45])
  p.fold('斜折底边，翻起小胸鳍',[-.22,0],[.55,.18],[.21,.02])
  p.draw('画一只大眼睛和金色鱼鳞',[[-.24,.34,.136,.136,'#fffad9'],...eye(-.24,.34,.091),[0,.39,.062,.08,gold],[.14,.29,.045,.06,gold]])
  p.lift('向前斜折，张开鱼尾',[{a:[.34,0],b:[.52,.48],m:[.81,.13],deg:60}])

  stand(p)
},[-25,26])
add('Turtle','#50ac72','#b8df72',p=>{
  p.start('square')
  p.sym('把上面两个角折到中间，留出头部',[-.18,1],[-1,.29],[-.92,.94])
  p.sym('把下面两个角向内折，留出尾尖',[-.06,-1],[-1,-.29],[-.96,-.94])
  for(const s of [-1,1]) p.sym('把两只脚尖向外翻出',[-.72,.39*s],[-.38,.68*s],[-.32,.39*s],1)
  p.turn('翻到龟背朝上的一面')
  p.draw('画上两只眼睛和一圈龟甲花纹',[...pair(s=>eye(s*.13,.81,.046)).flat(),
    ...[-.35,0,.35].flatMap(x=>[-.31,0,.31].map(y=>[x,y,.14,.13,'#287956']))])
  p.lift('沿两侧折线压低四脚，拱起龟背',pair(s=>({a:[s*.48,-1],b:[s*.48,1],m:[s*.91,0],deg:-48})))
},[142,42])

const corners = fn => pair(x=>pair(y=>fn(x,y))).flat()
const blintz = p => p.start('square').folds('四个角分别向中心折齐',
  corners((x,y)=>[[x,0],[0,y],[x*.9,y*.9]]))
add('Fortune Teller','#fa87aa','#ffd688',p=>{
  blintz(p)
  p.turn('翻过来，四个尖角压在下面')
  p.folds('再次把四个角折向中心',[[...row(.5),[0,.9]],[...row(-.5),[0,-.9]],
    ...pair(s=>[[s*.5,-1],[s*.5,1],[s*.9,0]])])
  p.pre('横竖对折再展开，压出十字线',[[...mid,[.4,0]],[...row(0),[0,.4]]])
  p.turn('翻回有四个小口袋的一面')
  p.draw('在四个口袋上画彩色圆点',corners((x,y)=>[.34*x,.34*y,.075,.075,x>0?y>0?red:gold:y>0?'#5587ea':'#22bd95']))
  p.lift('把四个手指伸进纸袋，分别撑起袋口',corners((x,y)=>({a:[x*.5,0],b:[0,y*.5],m:[x*.13,y*.13],n:1,deg:57})))
},[17,48])
add('Pinwheel','#53c3dc','#ffcb53',p=>{
  blintz(p)
  p.draw('在中心点上红色图钉',[[0,0,.105,.105,red]])
  p.lift('按同一个方向掀起四片叶子的半边',corners((x,y)=>({
    a:x===y?[x,0]:[0,y],b:x===y?[0,y*.38]:[x*.38,0],m:[x*.12,y*.12],n:1,deg:134})))
},[14,57])

// Each side spans 60 degrees on the flat sheet. Tuck the spare 15 degrees
// on either side into the bisector plane shared by neighbouring panels.
add('Pyramid','#efae49','#ffe299',p=>{
  p.start('square')
  p.pre('沿两条对角线折好再展开',[[[-1,-1],[1,1],[.8,0]],[[-1,1],[1,-1],[.8,0]]])
  const slope = Math.acos(1/Math.sqrt(3))*180/Math.PI
  const k = .43
  p.folds('将四角向背面折好，修齐塔底',corners((x,y)=>[[x,k*y],[k*x,y],[.9*x,.9*y],undefined,{back:true}]))
  const panels = [], pleats = []
  for (const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const axis = (u,v)=>[x*u-y*v,y*u+x*v]
    const sector = (a,b)=>a*x+b*y>Math.abs(b*x-a*y)
    panels.push({a:[0,0],b:axis(0,1),where:(_,__,a,b)=>sector(a,b),deg:-slope})
    for (const s of [-1,1]) {
      const b = axis(1,s/Math.sqrt(3))
      for(const f of p.faces.slice()) p._split(f,[0,0],b)
      pleats.push({a:[0,0],b,where:(_,__,a,b)=>sector(a,b)&&s*(b*x-a*y)>(a*x+b*y)/Math.sqrt(3),deg:slope-180,free:true})
    }
  }
  for(const s of [-1,1]) for(const f of p.faces.slice()) p._split(f,[0,0],[1,s])
  p.lift('提起纸心，把四个角向内捏成窄褶',[...panels,...pleats],true)
  p.pose('转动金字塔，把四条底边放平',0,0,15)
},[20,20])
add('Folding Fan','#ed7291','#ffd3a2',p=>{
  tri(p)
  p.pre('左右对折再展开，找到扇柄中点',[[...mid,[.6,.1]]])
  const ribs = pair(s=>[.2,.45,.76].map((x,i)=>({a:[0,0],b:[s*x,1-x],m:[s*.92,.01],deg:i%2?-66:66}))).flat()
  arch(p,'捏住底边中点，把中间的褶子向下折',-33)
  p.lift('从中间向两边交替正折和反折，展开扇面',ribs)
},[0,59])
add('Ufo','#8085df','#a6e8ff',p=>{
  tri(p)
  p.back('把上角折到背后，压平舱顶',...row(.47),[0,.89])
  p.fold('向上翻起下沿，折出飞碟圆盘',...row(.095),[0,.01])
  p.draw('画出驾驶舱和一排彩灯',[[0,.32,.23,.105,'#7adefb'],...Array.from({length:9},(_,i)=>[(i-4)*.16,.143,.034,.034,i%2?gold:red])])
  p.lift('将圆盘沿横线翻向前方，立起驾驶舱',[{a:[-1,.19],b:[1,.19],m:[0,.13],deg:61}])
  p.lift('把驾驶舱的顶部向后折弯',[{a:[-1,.39],b:[1,.39],m:[0,.43],deg:-48}])
  stand(p)
},[17,26],'white')

add('Lily','#f18abb','#ffdef0',p=>{
  water(p)
  for(const side of ['正面','反面']){
    p.sym('把'+side+'下方两角向上折出花瓣',[0,-1],[-.6,-.6],[-.93,-.97],1)
    p.turn('翻转花朵，整理两侧的尖角')
  }
  p.draw('在花心点上金黄色的花蕊',pair(s=>[s*.056,-.23,.034,.072,gold]))
  arch(p,'沿花心向内合拢两侧花瓣',27)
  p.lift('把花瓣的尖端向外卷',pair(s=>({a:[s*.28,-1],b:[s*.28,0],m:[s*.36,-.44],deg:-64})))
  p.pose('将花朵立起来，轻轻整理花瓣',90)
},[35,40])
add('Pine Tree','#238e66','#8ed999',p=>{
  tri(p)
  for(const h of [.28,.55]){
    p.fold('把树尖沿横线向下折',...row(h),[0,.94])
    p.fold('留出一条窄褶，再把树尖向上翻',...row(h-.054),[0,h-.15],2)
  }
  p.draw('给树顶点上金星，枝头画上彩球',[[0,.705,.048,.048,gold],...pair(s=>[[s*.38,.12,.046,.046,red],[s*.22,.32,.041,.041,gold],[s*.09,.54,.03,.03,red]]).flat()])
  p.draw('在树冠底部画上树干',[[0,.05,.074,.05,'#9a5933',{box:true}]])
  arch(p,'把左右树枝向后弯，让树冠撑开',-39)
  stand(p)
})
add('Clover','#43b878','#a3dc72',p=>{
  blintz(p)
  p.turn('翻到背面，把叶柄中心朝上')
  p.folds('把四个外角折回中心',[[...row(.5),[0,.9]],[...row(-.5),[0,-.9]],
    ...pair(s=>[[s*.5,-1],[s*.5,1],[s*.9,0]])])
  p.turn('翻回四片叶子朝上的一面')
  p.draw('在四片叶子上画出心形斑纹',corners((x,y)=>[
    [x*.39,y*.264,.102,.099,'#22794a'],[x*.264,y*.39,.099,.102,'#22794a'],
    [x*.283,y*.283,.113,.113,'#22794a'],[x*.22,y*.22,.066,.066,'#22794a'],
  ]).flat())
  p.lift('把四片叶子的尖端从中心掀起',corners((x,y)=>({a:[x*.5,0],b:[0,y*.5],m:[x*.13,y*.13],n:1,deg:60})))
  p.lift('把每片叶尖向下弯，收圆叶缘',corners((x,y)=>({a:[x*.16,0],b:[0,y*.16],m:[x*.05,y*.05],n:1,deg:42})))
},[0,68])

add('Heart','#f45070','#ff91a7',p=>{
  p.start('diamond')
  p.fold('把上角折到纸心',...row(.5),[0,.9])
  p.fold('把下角向上折到顶边',...row(-.25),[0,-.9])
  p.sym('把左右两段底边向上折到中线',[0,-.25],[-.5,.25],[-.75,-.19])
  p.symBack('把左右尖角折到背后',[-.52,0],[-.52,1],[-.6,.375])
  p.back('收起上面两个小尖角',[-.1,.61],[-.6,.61],[-.24,.7])
  arch(p,'把爱心两瓣轻轻向后弯',-21)
  stand(p)
})
function tray(p,w,h,basket){
  p.start('square')
  for(const s of [-1,1]) p.pre(s<0?'折出前侧底边再展开':'折出后侧底边再展开',[[...row(s*h),[0,s*.92]]])
  const box=ends(p,w)
  box.strips('沿两侧折线立起左右短边')
  for(const s of [-1,1]){
    const text=s<0?'竖起前壁，把两个角向内收':'竖起后壁，同样收好两角'
    if(basket) box.fins([text,'向侧面绕折右边的三角','把左边三角也绕到侧面'],s*h,s,s,true)
    else box.wall([text],s*h,s,s)
  }
}
add('Basket','#de9452','#ffe09c',p=>tray(p,.55,.55,true),[34,32])
add('Snack Tray','#ec839d','#ffe4ac',p=>tray(p,.74,.49,false),[28,43])
add('Envelope','#72b6e4','#fff0ce',p=>{
  p.start('diamond')
  p.sym('左右两角折向中心',[-.5,0],[-.5,1],[-.9,0])
  p.fold('把下角向上折，盖住左右两片',...row(-.42),[0,-.9])
  p.draw('给封口画上红色爱心',[[-.038,.047,.05,.05,red],[.038,.047,.05,.05,red],[0,.001,.058,.046,red],[0,-.036,.026,.03,red]])
  p.lift('把上盖向下翻，留出一点开口',[{a:[-1,.45],b:[1,.45],m:[0,.9],deg:125}])
},[17,48],'white')
