import { water } from './figures.js'
import { ends } from './solids.js'

const models = []
function add(name, color, back, build, view = [10, 12], up = 'white') {
  models.push({ name, color, back, build, view, up, thumb: 'png', cat: 'Figures', level: 'Easy' })
}
const pair = fn => [-1, 1].map(fn)
const across = y => [[-1,y],[1,y]]
const center = [[0,-1],[0,1]]
const triangle = (p, down = false) => p.start('diamond').fold(
  down ? '上角对准下角，折成倒三角' : '下角对准上角，折成大三角', ...across(0), [0,down ? .5 : -.5])
const stand = p => p.pose('扶住底边，把作品立起来', 82)
const eyes = (x,y,r) => pair(s => [[s*x,y,r,r*1.18,'#382635'],[s*x-.28*r,y+.36*r,.28*r,.28*r,'#ffffff']]).flat()
const bend = (p,text,deg) => p.lift(text,pair(s => ({a:center[0],b:center[1],m:[s*.2,0],deg})))

function aircraft(p, glider) {
  p.start('square').pre('左右对折再展开，留下中线',[[...center,[-.5,0]]])
  if (glider) p.fold('把上边向下折到纸的中间，加厚机头',...across(.5),[0,.9])
  const top = glider ? .5 : 1
  const nose = glider ? .22 : 0
  p.sym('两边的肩角斜着向中间折，左右要一样宽',[-nose,top],[-1,top-1+nose],[-.95,top-.05])
  if (!glider) p.sym('把两条斜边再向中线折，收尖机头',[0,1],[-.5,0],[-.9,-.5])
  p.fold('沿中线合起左右两半，压紧机身',...center,[-.2,-.4])
  p.pose('把机身竖起来，中线朝下',0,-90)
  const wing = back => ({a:[glider ? .16 : 0,top],b:[glider ? .16 : .23,-1],m:[.6,-.89],n:1,back,deg:90})
  p.lift('捏住机身，把左翼向下翻到水平',[wing(false)])
  p.lift('同样放平右翼，让两翼一样高',[wing(true)])
  if (glider) p.lift('把两侧翼尖向上翘起，留出小尾翼',[false,true].map(back => ({
    a:[.82,-1],b:[.82,1],m:[.94,-.8],n:1,back,deg:-80
  })))
}
add('Paper Plane','#7CC6FE','#FFFDF8',p => aircraft(p,false),[49,48],'white')
add('Glider Jet','#73D6B5','#FFFDF8',p => aircraft(p,true),[42,42],'white')

add('Butterfly','#F99AC2','#FFF6D6',p => {
  water(p)
  p.sym('只拿最上层，把左右下角斜向上折成翅膀',[-.12,-1],[-.72,-.58],[-.9,-.95],1)
  p.turn('翻过来，让完整的一面朝上')
  p.fold('把顶角向下折，让尖尖露出底边',...across(-.55),[0,-.1],1)
  p.back('把露出的小尖角翻到背后扣住',...across(-1),[0,-1.08],1)
  p.turn('翻回正面，找到翅膀中间的折痕')
  p.draw('给两对翅膀点上彩色斑点',pair(s=>[[s*.68,-.88,.066,.066,'#b34079'],[s*.48,-.54,.045,.045,'#fff1b5']]).flat())
  bend(p,'捏住中间，把两边翅膀轻轻抬起',40)
  p.pose('转动蝴蝶，让大翅膀朝上',-18,0,180)
},[4,52],'color')

add('Puppy','#F2B880','#FFF8EE',p => {
  triangle(p,true)
  p.sym('把两边的尖角斜向下折成垂耳',[-.36,0],[-.68,-.32],[-.92,-.03])
  p.fold('把下角向上翻，折出小嘴',...across(-.68),[0,-.95])
  p.draw('画上圆眼睛和棕鼻子',[...eyes(.21,-.32,.052),[0,-.51,.09,.063,'#693c31']])
  p.lift('把两只耳朵从脸旁轻轻掀起',pair(s=>({a:[s*.36,0],b:[s*.68,-.32],m:[s*.37,-.54],n:1,deg:24})))
  stand(p)
})

add('Kitty','#FFD57E','#FFFDF8',p => {
  triangle(p)
  p.fold('把顶角向下折，压平头顶',...across(.65),[0,.9])
  p.sym('左右两角朝上斜折，露出尖耳朵',[-.12,0],[-.68,.45],[-.94,.02])
  p.turn('翻到光滑的一面')
  p.draw('画上眼睛、粉鼻子和两边的胡须',[...eyes(.18,.32,.044),[0,.21,.046,.031,'#ea7584'],
    ...pair(s=>[.16,.21].map(y=>[s*.25,y,.066,.008,'#684132'])).flat()])
  p.lift('从背后把耳朵轻轻打开一点',pair(s=>({a:[s*.12,0],b:[s*.68,.45],m:[s*.31,.76],n:1,back:true,deg:18})))
  stand(p)
})

add('Fox','#F5936C','#FFF6EB',p => {
  triangle(p)
  p.sym('把左右尖角对准顶角，折成菱形',[0,0],[-.5,.5],[-.9,.03])
  p.turn('翻到背面')
  p.fold('沿中线把左半边折到右边',...center,[-.2,.5])
  p.rot('把长边转到左上方，让短边贴着桌面',-45)
  p.fold('把前面的尖角向下翻，折出狐狸脸',...across(.43),[.68,.65],1)
  p.draw('画上眼睛和黑鼻头',[[.57,.36,.023,.026],[.66,.36,.023,.026],[.684,.206,.021,.018]])
  p.lift('把后面一只耳朵向外打开',[{a:[.44,.44],b:[.71,.35],m:[.68,.65],n:1,back:true,deg:63}])
  p.lift('轻轻抬起另一只耳朵',[{a:[.48,.48],b:[.71,.48],m:[.68,.65],n:2,deg:20}])
  p.lift('把后面的小尖角向前弯成尾巴',[{a:[.28,0],b:[.19,.19],m:[.05,.02],deg:69}])
  p.pose('扶住底边，让尾巴撑住身体',90)
},[38,12])

add('Tulip','#FA8CA8','#FFE8F0',p => {
  triangle(p)
  p.sym('从底边中点起折，让两个尖角向上张开',[0,0],[-.58,.42],[-.9,.02])
  p.turn('翻到花朵背面')
  p.sym('把两侧突出的小角向内折一点',[-.51,0],[-.51,1],[-.56,.42])
  p.turn('翻回正面')
  bend(p,'托住花心，让两边花瓣向前合拢',21)
  stand(p)
})

add('Flower Cup','#84C8F8','#FFFDF8',p => {
  triangle(p)
  const h = 2-Math.SQRT2
  p.to('把左角折到右斜边上，让折过来的上边保持水平',[-1,0],[1-h,h])
  p.to('把右角折到左斜边上，对齐上边',[1,0],[h-1,h])
  p.pre('沿着杯身上边捏出折痕',[[...across(h),[0,.9]]])
  // Split before turning the tips down so each lip keeps its entire flap.
  for (const f of p.faces.slice()) p._split(f,...across(h))
  p.fold('在杯身上方留一小段，把前层尖角翻下来',...across(h+.12),[0,.9],1)
  p.back('把后层尖角翻到背面，两边一样高',...across(h+.12),[0,.9],1)
  const lips = [false,true].map(back => ({
    a:[-1,h],b:[1,h],m:[.02,.67],where:(_,y) => (back ? y : -y) > h,back,deg:0,name:back ? 'rear' : 'front'
  }))
  p.lift('轻轻松开两片小三角，给杯口留出空隙',[...lips,...[false,true].map(back => ({
    a:[-1,h+.12],b:[1,h+.12],m:[0,.47],n:1,back,deg:52
  }))])
  p.lift('从中间轻轻撑开前后两层杯口',lips.map(({name})=>({on:name,deg:48})))
  stand(p)
},[23,42])

add('Gift Box','#B792F6','#FFF6DF',p => {
  p.start('square')
  for (const s of [-1,1]) {
    p.pre(s<0?'把左边折到中线再展开':'把右边折到中线再展开',[[[s*.5,-1],[s*.5,1],[s*.9,0]]])
    p.pre(s<0?'把下边折到中线再展开':'把上边折到中线再展开',[[...across(s*.5),[0,s*.9]]])
  }
  const box = ends(p,.5)
  box.strips('沿折痕立起左侧盒壁',[-1])
  box.strips('把右侧盒壁也立起来',[1])
  for (const s of [-1,1]) box.wall([s<0?'抬起前壁，两角沿对角线向内收':'抬起后壁，也把两个角向内收',
    '把右边的小耳朵贴紧侧壁','把左边的小耳朵也贴好'],s*.5,s,s)
  p.pose('转动盒子，检查四个角是否方正',0,0,15)
},[42,34])

add('Crown','#F5C451','#FFF9E6',p => {
  triangle(p,true)
  p.sym('把左右两角折到最下面的尖角',[0,0],[-.5,-.5],[-.95,-.02])
  p.sym('把两个尖角朝外斜折，做出皇冠的尖顶',[0,-.37],[-.29,-.54],[-.03,-.94],1)
  p.fold('把前层下角向上折成帽檐',...across(-.62),[0,-.94],1)
  p.back('把后层下角向上翻到背面',...across(-.62),[0,-.94],1)
  p.draw('在帽檐上画一排彩色宝石',[[0,-.49,.05,.06,'#e74b68'],...pair(s=>[s*.19,-.49,.034,.04,'#3b96b5'])])
  bend(p,'把两侧向后弯出弧度',-28)
  stand(p)
},[17,18])

export default models
