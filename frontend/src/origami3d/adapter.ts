import type { Tutorial } from '../geometry/types'
import { Story } from './engine.js'
import { MODELS } from './models/index.js'
import { order, translations } from './steps.json'

const pngIds = new Set(MODELS.filter(model => model.thumb === 'png').map(model => model.id))
const catalog = [
  ['crane','千纸鹤','玩具与飞行','入门','#F28372','#FFFDF8','珊瑚红','奶白'],
  ['paper-plane','纸飞机','玩具与飞行','入门','#7CC6FE','#FFFDF8','天空蓝','奶白'],
  ['viking-longship','海盗小帆船','玩具与飞行','进阶','#C88F5B','#FFF8EC','曲奇棕','奶白'],
  ['puppy','小狗狗','动物折纸','入门','#F2B880','#FFF8EE','杏黄','米白'],
  ['house','小红房','盒子与小物','进阶','#E8715E','#F7F2E8','屋顶红','米白'],
  ['fortune-teller','东南西北','玩具与飞行','入门','#fa87aa','#ffd688','桃粉','杏黄'],
  ['rabbit','小兔子','动物折纸','入门','#ffcdcf','#fff3e8','桃粉','米白'],
  ['gift-box','礼物盒','盒子与小物','入门','#B792F6','#FFF6DF','淡紫','奶黄'],
  ['heart','小爱心','盒子与小物','入门','#f45070','#ff91a7','莓红','浅粉'],
  ['waterbomb-base','双三角（水弹基础）','入门基础','入门','#48b9e9','#b6edff','水蓝','浅蓝'],
  ['square-base','双正方形（方基础）','入门基础','入门','#ae88ef','#e3d1ff','浅紫','淡紫'],
  ['bird-base','鸟基础（千纸鹤基础）','入门基础','入门','#fa8564','#ffd399','珊瑚红','杏黄'],
  ['kite-base','风筝基础','入门基础','入门','#50c9b4','#ffe08a','薄荷绿','奶黄'],
  ['penguin','小企鹅','动物折纸','入门','#334e81','#fff9ed','靛蓝','暖白'],
  ['whale','大鲸鱼','动物折纸','入门','#579adf','#ade8ff','海蓝','浅蓝'],
  ['goldfish','小金鱼','动物折纸','入门','#ff823f','#f04332','橘红','朱红'],
  ['turtle','小乌龟','动物折纸','进阶','#50ac72','#b8df72','草绿','嫩绿'],
  ['pinwheel','小风车','玩具与飞行','入门','#53c3dc','#ffcb53','湖蓝','金黄'],
  ['pyramid','金字塔','玩具与飞行','入门','#efae49','#ffe299','金黄','奶黄'],
  ['folding-fan','小扇子','玩具与飞行','入门','#ed7291','#ffd3a2','玫红','浅橙'],
  ['ufo','飞碟','玩具与飞行','入门','#8085df','#a6e8ff','蓝紫','冰蓝'],
  ['lily','小百合','鲜花自然','进阶','#f18abb','#ffdef0','花粉','浅粉'],
  ['pine-tree','圣诞树','鲜花自然','入门','#238e66','#8ed999','松绿','浅绿'],
  ['clover','四叶草','鲜花自然','入门','#43b878','#a3dc72','翠绿','嫩绿'],
  ['basket','小篮子','盒子与小物','进阶','#de9452','#ffe09c','焦糖棕','麦黄'],
  ['snack-tray','零食兜','盒子与小物','入门','#ec839d','#ffe4ac','樱花粉','奶黄'],
  ['envelope','小信封','盒子与小物','入门','#72b6e4','#fff0ce','天蓝','米黄'],
  ['glider-jet','滑翔机','玩具与飞行','入门','#73D6B5','#FFFDF8','薄荷绿','奶白'],
  ['butterfly','小蝴蝶','玩具与飞行','入门','#F99AC2','#FFF6D6','桃粉','奶黄'],
  ['kitty','小猫咪','动物折纸','入门','#FFD57E','#FFFDF8','奶黄','奶白'],
  ['fox','小狐狸','动物折纸','入门','#F5936C','#FFF6EB','橘红','暖白'],
  ['tulip','郁金香','鲜花自然','入门','#FA8CA8','#FFE8F0','花粉','浅粉'],
  ['flower-cup','小水杯','盒子与小物','入门','#84C8F8','#FFFDF8','水蓝','奶白'],
  ['crown','小皇冠','盒子与小物','入门','#F5C451','#FFF9E6','金黄','米白'],
  ['treasure-chest','小宝箱','盒子与小物','进阶','#EAB354','#FFF5DF','香槟金','奶黄'],
  ['swan','白天鹅','动物折纸','进阶','#9AC7F8','#FFFFFF','浅天蓝','纯白'],
  ['hummingbird','小蜂鸟','玩具与飞行','进阶','#66C9B8','#F6FFFD','湖水绿','薄荷白'],
  ['peacock','小孔雀','动物折纸','挑战','#58B8C8','#F2FCFE','孔雀蓝','浅蓝白'],
  ['frog','小青蛙','动物折纸','挑战','#7ED2A4','#F5FFF9','薄荷绿','奶白'],
  ['flamingo','火烈鸟','动物折纸','挑战','#F792B5','#FFF5F8','樱花粉','奶白'],
  ['octopus','小章鱼','动物折纸','挑战','#F08CA8','#FFF4F8','桃粉','粉白'],
  ['moon-rocket','小火箭','玩具与飞行','挑战','#8E84F7','#F6F4FF','星光紫','奶白'],
  ['flapping-bird','会飞的小鸟','玩具与飞行','入门','#78B8F2','#FFFDF8','晴空蓝','奶白'],
  ['dragon','小飞龙','动物折纸','进阶','#DF6B95','#FFF3F8','玫瑰粉','奶白'],
  ['phoenix','小凤凰','玩具与飞行','进阶','#F2B84B','#FFF9EB','金黄','奶黄'],
] as const

function tip(text: string) {
  if (text.includes('画')) return '先用铅笔轻轻画，位置满意了再涂色哦。'
  if (text.includes('再展开')) return '先按住对齐的纸边，用指腹压清折痕，再慢慢打开。'
  if (/撑|夹|塞/.test(text)) return '用指尖留出一点空隙，轻轻推，别把纸扯破了。'
  if (/立|站/.test(text)) return '先扶稳底部，两边都稳了再松手哦。'
  return '可以暂停动画，转到侧面看看纸角的位置，再慢慢跟着做。'
}

export const origami3DTutorials = catalog.map<Tutorial>(([engineModelId,title,category,difficulty,frontColor,backColor,frontName,backName]) => {
  const id = 'mihai-' + engineModelId
  const steps = order[engineModelId]
  return {
    id, engineModelId, title, category, difficulty, is3D: true,
    subtitle: '一张方纸，' + steps.length + ' 步折出' + title,
    estimatedMinutes: Math.ceil(steps.length * 1.5),
    attribution: 'Origami in 3D (mihaistancu/origami, MIT)',
    thumbUrl: './thumbs/' + engineModelId + (pngIds.has(engineModelId) ? '.png' : '.webp'),
    paper: { shape:'square', size: 1, frontColor, backColor, frontName, backName },
    finishMarks: [],
    actions: steps.map((key,i) => {
      const [shortInstruction,text] = translations[key]
      // Legacy geometry fields are unused by Story. Pages owns each physical crease.
      return { step:i+1, id:id+'-'+(i+1), shortInstruction, instruction:text+'。', hint:tip(text),
        cue:shortInstruction, foldType:'valley', crease:{start:[0,0],end:[1,1]}, movingPoint:[0,1],targetPoint:[1,0] }
    })
  }
})

const cache = new Map<string, Story>()
export function getOrigami3DStory(id: string) {
  const cached = cache.get(id)
  if (cached) return cached
  const model = MODELS.find(m => m.id === id)
  if (!model || !Object.hasOwn(order,id)) throw new Error('没有找到这个折纸作品')
  const story = new Story(model)
  cache.set(id,story)
  return story
}
