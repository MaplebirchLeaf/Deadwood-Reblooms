import Kylar from './Named/Kylar';
import { blazerUniform, robinLongUniform, robinUniform, uniform } from './School';
import Sydney from './Named/Sydney';

// DEBUG 只选衣柜模板，不触发对应剧情。未区分男女时共用同一套。
export type Look = [english: string, chinese: string, male: string | typeof uniform, female?: string, accessory?: string];

const formal: Look = ['Formal', '晚礼服', 'tuxedo', 'evening-gown'];
const taylor: Look = ['English play · Taylor', '语文课话剧 · 泰勒', 'play-taylor'];
const sterling: Look = ['English play · Sterling', '语文课话剧 · 斯特林', 'play-sterling'];
const camo: Look = ['Camouflage', '迷彩装', 'forest-camo'];
const teacher: Look = ['Teaching', '授课', 'teacher'];
const schoolSwim: Look = ['School swimwear', '学校泳装', 'swim-school-shorts', 'swim-school-suit'];
const schoolSwimShirt: Look = ['School swimwear', '学校泳装', 'swim-school-shirt', 'swim-school-suit'];
const initiate: Look = ['Initiate', '见习教徒', 'initiate-robe', 'novice-habit'];
const monk: Look = ['Monk or nun', '修士与修女', 'monk-habit', 'long-nun-habit'];
const track: Look = ['Jogging', '慢跑', 'tracksuit'];
const towel: Look = ['Towel', '浴巾', 'towel'];

export const looks: Record<string, [chinese: string, ...outfits: Look[]]> = {
  Alex: [
    '艾利克斯',
    ['Everyday', '日常', 'alex-trousers', 'alex-denim-skirt'],
    ['Farm work', '农场劳动', 'alex-farm'],
    ['Denim shorts', '牛仔短裤', 'alex-shorts'],
    ['Shorts / Skirt', '短裤 / 格裙', 'alex-shorts', 'alex-skirt'],
    ['Winter', '冬装', 'alex-coat'],
    ['Sleepwear', '睡衣', 'alex-sleep']
  ],
  Adrian: ['阿德里安', ['Bank', '银行', 'adrian-trousers', 'adrian-skirt'], ['At home', '居家', 'adrian-casual']],
  Avery: [
    '艾弗里',
    ['Business', '商务装', 'business-suit', 'avery-skirt-suit'],
    ['Formal', '晚礼服', 'tuxedo', 'split-evening-gown'],
    ['Skyscraper ceremony', '摩天大楼仪式', 'tuxedo', 'split-evening-gown', 'avery-hound'],
    ['Pyjamas', '睡衣', 'pyjamas'],
    ['Mansion', '大宅就寝', 'pyjamas', 'avery-nightgown'],
    ['Bathrobe', '浴袍', 'avery-bathrobe'],
    towel
  ],
  Bailey: ['贝利', ['At home', '居家', 'bailey-home'], ['Outdoors', '外出', 'bailey-formal']],
  Briar: ['布莱尔', ['Club', '俱乐部', 'briar-suit', 'briar-gown']],
  Charlie: ['查理', ['Dance', '舞蹈服', 'charlie-dance']],
  Darryl: ['达里尔', ['Formal', '晚礼服', 'tuxedo', 'feathered-dress', 'darryl-glasses'], ['Office', '办公室初见', 'tuxedo', 'feathered-dress', 'darryl-glasses-up']],
  Doren: [
    '多伦',
    ['Teaching', '授课', 'doren-waistcoat', 'doren-blouse'],
    ['Spring / summer', '春夏日常', 'doren-casual'],
    ['Autumn / winter', '秋冬日常', 'doren-polo-jumper'],
    ['Jumper', '套头毛衣', 'doren-jumper'],
    track,
    ['Volleyball', '沙滩排球', 'swim-board-shorts', 'swim-bikini']
  ],
  Eden: ['伊甸', ['Hunting', '出猎', 'eden-hunting'], ['Christmas coat', '圣诞外套', 'eden-jacket'], ['Scarf', '冬季围巾', 'eden-jacket', 'eden-jacket', 'eden-scarf']],
  Grant: ['格兰特', ['Police station', '警察局', 'business-suit']],
  Gwylan: [
    '格威岚',
    ['Forest shop', '森林商店', 'gwylan-shop'],
    ['Ritual robes', '仪式长袍', 'gwylan-robe', 'gwylan-gown'],
    ['Town', '镇上', 'gwylan-town'],
    ['Winter', '冬装', 'gwylan-winter'],
    ['Summer', '夏装', 'gwylan-shorts', 'gwylan-boyshorts'],
    ['Shirt', '衬衫', 'gwylan-trousers', 'gwylan-skirt'],
    ['Vintage', '复古正装', 'vintage-pantsuit', 'vintage-skirtsuit'],
    ['Witch', '女巫', 'gwylan-witch'],
    ['Brown fox', '棕狐狸', 'gwylan-fox', 'gwylan-fox', 'gwylan-mask'],
    ['Unmasked', '摘下面具', 'gwylan-fox'],
    ['Forest shop in winter', '森林商店 · 冬季', 'gwylan-shop-winter']
  ],
  Harper: ['哈珀', ['Hospital', '诊室', 'harper'], ['Gas mask', '防毒面具', 'harper', 'harper', 'harper-gas-mask'], formal],
  'Ivory Wraith': ['象牙怨灵', ['Apparition', '显形', 'ivory-robe', 'ivory-robe', 'ivory-necklace'], ['Missing necklace', '项链失窃', 'ivory-robe'], ['Old temple', '旧神殿', 'ivory-habit']],
  Jordan: ['约旦', ['Robe', '司祭长袍', 'jordan'], ['Hood up', '戴兜帽', 'jordan-hood'], towel],
  Kylar: [
    '凯拉尔',
    ['School', '校服', blazerUniform],
    ['Everyday', '日常', Kylar.daily],
    ['Blazer and hoodie', '连帽衫配夹克', 'school-blazer', 'school-blazer-skirt'],
    ['Hoodie', '连帽衫', 'kylar-hoodie'],
    ['Monster hoodie', '怪兽连帽衫', 'kylar-monster'],
    ['Oversized hoodie', '宽大连帽衫', 'kylar-oversized'],
    ['Hoodie / Hoodie dress', '连帽衫 / 连帽裙', 'kylar-hoodie', 'kylar-hoodie-dress'],
    ['Summer', '夏装', 'kylar-shorts', 'kylar-sundress'],
    taylor,
    sterling,
    ['Gothic suit / Gown', '哥特西装 / 礼裙', 'gothic-suit', 'gothic-gown'],
    ['Wedding', '玫瑰婚服', 'kylar-wedding-suit', 'kylar-wedding-dress'],
    ['Christmas', '圣诞装', 'christmas'],
    formal,
    ['Vintage', '复古正装', 'vintage-pantsuit', 'vintage-skirtsuit'],
    ['Formal · Shirt and breeches', '正装 · 衬衫与马裤', 'breeches'],
    ['Formal · Tuxedo / Ballgown', '正装 · 晚礼服 / 舞会礼裙', 'tuxedo', 'ballgown'],
    ['Prison', '囚服', 'prison-jumpsuit'],
    schoolSwim,
    ['Beach swimwear', '海滩泳装', 'swim-board-shorts', 'swim-bikini'],
    ['Swim shirt', '游泳上衣', 'swim-shirt']
  ],
  Landry: ['兰德里', ['Everyday', '日常', 'landry-sweater', 'landry-cardigan']],
  Leighton: ['礼顿', ['Teaching', '授课', 'suit-and-tie', 'skirt-suit-and-tie'], formal],
  Marlow: ['马洛', ['Casino', '赌馆', 'dealer-uniform']],
  Mason: ['梅森', teacher, schoolSwim, ['Swimming', '泳装', 'swim-speedo', 'swim-one-piece'], track, ['Diving', '潜水服', 'swim-diving']],
  Morgan: ['摩根', ['Worn formalwear', '破损礼服', 'tuxedo', 'evening-gown']],
  Niki: ['尼奇', ['Trench coat', '长风衣', 'niki-coat'], camo],
  Quinn: [
    '奎恩',
    ['Business', '商务装', 'business-suit', 'quinn-skirt-suit'],
    ['Trouser suit', '西裤套装', 'business-suit'],
    ['Winter', '冬装', 'quinn-coat', 'quinn-fur-coat'],
    ['Pool party', '泳池派对', 'swim-speedo', 'swim-bikini', 'quinn-shades']
  ],
  Remy: ['雷米', ['Riding habit', '骑装', 'remy-riding'], ['White half mask', '白色半脸面具', 'remy-riding', 'remy-riding', 'remy-mask']],
  River: ['瑞沃', teacher, ['Everyday', '日常', 'river-shirt'], ['Temple', '神殿', 'monk-habit', 'long-nun-habit']],
  Robin: [
    '罗宾',
    ['Everyday', '日常', 'robin-shorts', 'robin-sundress'],
    ['Shirt', '衬衫', 'robin-trousers', 'robin-skirt'],
    ['School', '校服', robinUniform],
    ['Long uniform', '长款校服', robinLongUniform],
    initiate,
    monk,
    schoolSwimShirt,
    ['Winter', '冬装', 'robin-puffer'],
    ['Hoodie', '连帽衫', 'robin-hoodie'],
    ['Pyjamas', '睡衣', 'pyjamas'],
    ['Witch', '女巫', 'robin-witch'],
    ['Ghost', '幽灵', 'robin-ghost'],
    ['Vampire', '吸血鬼', 'robin-vampire'],
    ['Formal gift', '礼物 · 正装', 'tuxedo', 'gothic-gown'],
    ['Kimono', '礼物 · 和服', 'robin-kimono'],
    ['Christmas', '礼物 · 圣诞装', 'christmas'],
    ['English play', '语文课话剧 · 圣诞树', 'robin-tree']
  ],
  Sam: ['萨姆', ['Everyday', '日常', 'sam-cardigan'], ['Kitchen', '厨师服', 'sam-chef'], ['Opening', '开业典礼', 'business-suit', 'evening-gown']],
  Sirris: ['西里斯', ['Teaching', '授课', 'sirris-teacher'], ['Turtleneck', '高领毛衣', 'sirris-turtleneck'], ['Summer', '夏装', 'sirris-sleeveless'], ['Shirt', '扣领衬衫', 'sirris-shirt'], camo],
  Sydney: [
    '悉尼',
    ['School', '校服', uniform, undefined, 'sydney-school'],
    ['Everyday', '日常', 'sydney-vest', 'sydney-skirt'],
    initiate,
    monk,
    ['Priest', '司祭', 'jordan'],
    ['Winter', '冬装', 'sydney-coat'],
    schoolSwimShirt,
    ['Beach swimwear', '海滩泳装', 'swim-board-shorts', 'swim-bikini'],
    ['Speedo / Microkini', '紧身泳裤 / 暴露式比基尼', 'swim-speedo', 'swim-microkini'],
    ['Swapped swimwear', '互换泳装', 'swim-bikini', 'swim-board-shorts'],
    ['English play · Cass', '语文课话剧 · 卡斯', 'play-cass'],
    taylor,
    sterling,
    ['Shop shift', '商店帮工', Sydney.shop]
  ],
  Whitney: [
    '惠特尼',
    ['Leather jacket', '皮夹克', 'whitney-leather'],
    ['School', '校服', blazerUniform],
    ['Blazer and hoodie', '连帽衫配夹克', 'school-blazer', 'school-blazer-skirt'],
    ['Sweater', '毛衣', 'whitney-sweater'],
    ['Summer', '夏装', 'whitney-summer'],
    ['Hoodie', '连帽衫', 'whitney-hoodie'],
    ['Monster hoodie', '怪兽连帽衫', 'whitney-monster'],
    ['Oversized hoodie', '宽大连帽衫', 'whitney-oversized'],
    schoolSwim,
    ['Halloween', '万圣节', 'whitney-halloween']
  ],
  Winter: ['温特', ['Teaching', '授课', 'winter-teacher'], ['Everyday', '日常', 'shirt-trousers', 'shirt-skirt'], camo],
  Wren: ['伦恩', ['Everyday', '日常', 'wren-trousers', 'wren-skirt'], ['Heist', '劫案', 'waiter', 'waitress'], ['Prison', '囚服', 'prison-jumpsuit']],
  Zephyr: ['泽菲尔', ['Captain', '船长装', 'captain', 'captain', 'tricorn'], ['Without hat', '摘帽', 'captain']]
};
