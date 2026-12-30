import type { Tutorial } from '../geometry/types'
import { Story } from './engine.js'
import { MODELS } from './models/index.js'
import { order, translations } from './steps.json'

const classicIds = new Set(MODELS.filter(model => model.thumb === 'png').map(model => model.id))
const catalog = [
  ['crane','千纸鹤','飞行器','入门','#F28372','#FFFDF8','珊瑚红','奶白'],
  ['paper-plane','纸飞机','飞行器','入门','#7CC6FE','#FFFDF8','天空蓝','奶白'],
  ['glider-jet','滑翔机','飞行器','入门','#73D6B5','#FFFDF8','薄荷绿','奶白'],
  ['butterfly','小蝴蝶','飞行器','入门','#F99AC2','#FFF6D6','桃粉','奶黄'],
  ['puppy','小狗狗','动物','入门','#F2B880','#FFF8EE','杏黄','米白'],
  ['kitty','小猫咪','动物','入门','#FFD57E','#FFFDF8','奶黄','奶白'],
  ['fox','小狐狸','动物','入门','#F5936C','#FFF6EB','橘红','暖白'],
  ['tulip','郁金香','自然','入门','#FA8CA8','#FFE8F0','花粉','浅粉'],
  ['flower-cup','小水杯','器物','入门','#84C8F8','#FFFDF8','水蓝','奶白'],
  ['gift-box','礼物盒','器物','入门','#B792F6','#FFF6DF','淡紫','奶黄'],
  ['crown','小皇冠','器物','入门','#F5C451','#FFF9E6','金黄','米白'],
  ['flapping-bird','会飞的小鸟','飞行器','入门','#78B8F2','#FFFDF8','晴空蓝','奶白'],
  ['standing-crane','长腿白鹤','飞行器','入门','#A48AF4','#FFFDF8','薰衣草紫','奶白'],
  ['hummingbird','小蜂鸟','飞行器','进阶','#66C9B8','#F6FFFD','湖水绿','薄荷白'],
  ['phoenix','小凤凰','飞行器','进阶','#F2B84B','#FFF9EB','金黄','奶黄'],
  ['moon-rocket','小火箭','飞行器','挑战','#8E84F7','#F6F4FF','星光紫','奶白'],
  ['swan','白天鹅','动物','进阶','#9AC7F8','#FFFFFF','浅天蓝','纯白'],
  ['dragon','小飞龙','动物','进阶','#DF6B95','#FFF3F8','玫瑰粉','奶白'],
  ['peacock','小孔雀','动物','挑战','#58B8C8','#F2FCFE','孔雀蓝','浅蓝白'],
  ['flamingo','火烈鸟','动物','挑战','#F792B5','#FFF5F8','樱花粉','奶白'],
  ['ostrich','小鸵鸟','动物','挑战','#E89D72','#FFF7F1','杏橙','暖白'],
  ['frog','小青蛙','动物','挑战','#7ED2A4','#F5FFF9','薄荷绿','奶白'],
  ['stag-beetle','独角仙','动物','挑战','#7D8AC4','#F5F6FC','蓝紫','淡紫白'],
  ['scorpion','小蝎子','动物','挑战','#E28C66','#FFF6F0','陶土橙','暖白'],
  ['octopus','小章鱼','动物','挑战','#F08CA8','#FFF4F8','桃粉','粉白'],
  ['viking-longship','海盗小帆船','器物','进阶','#C88F5B','#FFF8EC','曲奇棕','奶白'],
  ['house','小红房','器物','进阶','#E8715E','#F7F2E8','屋顶红','米白'],
  ['treasure-chest','小宝箱','器物','进阶','#EAB354','#FFF5DF','香槟金','奶黄'],
  ['wing-chair','小沙发','器物','进阶','#B78CE8','#FAF5FF','丁香紫','淡紫白'],
  ['camper-van','小房车','器物','挑战','#77B7E8','#F5FAFF','天蓝','浅蓝白'],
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
    thumbUrl: './thumbs/' + engineModelId + (classicIds.has(engineModelId) ? '.png' : '.webp'),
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
