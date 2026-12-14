import { atom, read, update } from 'claude-code'
import type { Register, Timer } from 'claude-code'

// 月相：渐盈到满月，再渐亏回新月（不倒跳）。每 2 秒一相，一轮 8 步 16 秒。
const MOONS = ['🌑', '🌒', '🌓', '🌔', '🌕'] as const
const CYCLE = MOONS.length * 2 - 2
const STEP_S = 2

// 诗句：中外名家诗作；外文诗中文行为原创译文，中文原诗配原创英译；每 5 秒换一首，中英两行。
const POEMS = [
  { cn: '生如夏花之绚烂，死如秋叶之静美。', whoCn: '泰戈尔《飞鸟集》', en: '"Let life be beautiful like summer flowers and death like autumn leaves."', whoEn: 'Tagore' },
  { cn: '她走在美的光影里，好像夜晚。', whoCn: '拜伦《她走在美中》', en: '"She walks in beauty, like the night."', whoEn: 'Byron' },
  { cn: '我像一朵云独自漫游。', whoCn: '华兹华斯《咏水仙》', en: '"I wandered lonely as a cloud."', whoEn: 'Wordsworth' },
  { cn: '我能把你比作夏日吗？', whoCn: '莎士比亚《十四行诗·18》', en: '"Shall I compare thee to a summer\'s day?"', whoEn: 'Shakespeare' },
  { cn: '一片林子里分出两条路，我选了人更少的一条。', whoCn: '弗罗斯特《未选择的路》', en: '"Two roads diverged in a wood, and I — I took the one less traveled by."', whoEn: 'Frost' },
  { cn: '美即是真，真即是美。', whoCn: '济慈《希腊古瓮颂》', en: '"Beauty is truth, truth beauty."', whoEn: 'Keats' },
  { cn: '多少人爱过你欢悦的时刻。', whoCn: '叶芝《当你老了》', en: '"How many loved your moments of glad grace."', whoEn: 'Yeats' },
  { cn: '希望是有羽毛的东西。', whoCn: '狄金森《希望》', en: '"Hope is the thing with feathers."', whoEn: 'Emily Dickinson' },
  { cn: '老虎，老虎，火焰般辉煌，在夜晚的森林里。', whoCn: '布莱克《虎》', en: '"Tyger Tyger, burning bright, in the forests of the night."', whoEn: 'Blake' },
  { cn: '啊，我的爱人像朵红红的玫瑰。', whoCn: '彭斯《一朵红玫瑰》', en: '"O my Luve is like a red, red rose."', whoEn: 'Burns' },
  { cn: '去奋斗，去寻求，去发现，绝不屈服。', whoCn: '丁尼生《尤利西斯》', en: '"To strive, to seek, to find, and not to yield."', whoEn: 'Tennyson' },
  { cn: '看看我的功业吧，强者们，绝望吧！', whoCn: '雪莱《奥兹曼迪亚斯》', en: '"Look on my works, ye Mighty, and despair!"', whoEn: 'Shelley' },
  { cn: '如果你能珍惜每一个无情的六十秒，用全力的奔跑填满它。', whoCn: '吉卜林《如果——》', en: '"If you can fill the unforgiving minute with sixty seconds\' worth of distance run."', whoEn: 'Kipling' },
  { cn: '我辽阔广大，我包罗万象。', whoCn: '惠特曼《自我之歌》', en: '"I am large, I contain multitudes."', whoEn: 'Walt Whitman' },
  { cn: '我们所见所感，不过是一场梦中之梦。', whoCn: '爱伦·坡《梦中之梦》', en: '"All that we see or seem is but a dream within a dream."', whoEn: 'Edgar Allan Poe' },
  { cn: '雾，踩着小猫的轻脚步而来。', whoCn: '桑德堡《雾》', en: '"The fog comes on little cat feet."', whoEn: 'Carl Sandburg' },
  { cn: '告诉我，你打算如何度过你这野性而珍贵的一生？', whoCn: '玛丽·奥利弗《夏日》', en: '"Tell me, what is it you plan to do with your one wild and precious life?"', whoEn: 'Mary Oliver' },
  { cn: '不要温顺地走进那个良夜。', whoCn: '迪伦·托马斯《不要温顺地走进那个良夜》', en: '"Do not go gentle into that good night."', whoEn: 'Dylan Thomas' },
  { cn: '你可以踩进尘土，但像尘土一样，我仍将升起。', whoCn: '玛雅·安吉卢《我仍将升起》', en: '"You may trod me in the very dirt, but still, like dust, I\'ll rise."', whoEn: 'Maya Angelou' },
  { cn: '我把你的心随身携带。', whoCn: 'e.e. 卡明斯', en: '"i carry your heart with me."', whoEn: 'e.e. cummings' },
  { cn: '紧紧抓住梦想，因为梦想一旦死去。', whoCn: '兰斯顿·休斯《梦想》', en: '"Hold fast to dreams, for if dreams die."', whoEn: 'Langston Hughes' },
  { cn: '趁花期尚在，采集玫瑰花蕾吧。', whoCn: '赫里克《劝少女惜取时光》', en: '"Gather ye rosebuds while ye may."', whoEn: 'Robert Herrick' },
  { cn: '假如我们拥有足够的世界和时间。', whoCn: '马韦尔《致羞怯的情人》', en: '"Had we but world enough, and time."', whoEn: 'Andrew Marvell' },
  { cn: '水，到处都是水，却没有一滴可以喝。', whoCn: '柯勒律治《古舟子咏》', en: '"Water, water, every where, nor any drop to drink."', whoEn: 'Coleridge' },
  { cn: '我们将永不停止探索。', whoCn: 'T.S. 艾略特《小吉丁》', en: '"We shall not cease from exploration."', whoEn: 'T.S. Eliot' },
  { cn: '我们必须彼此相爱，否则就是死亡。', whoCn: '奥登《另一时段》', en: '"We must love one another or die."', whoEn: 'W.H. Auden' },
  { cn: '我想对你做的事，正如春天对樱桃树做的事。', whoCn: '聂鲁达《狂恋夏日》', en: '"I want to do with you what spring does with the cherry trees."', whoEn: 'Pablo Neruda' },
  { cn: '我们都身处阴沟，但仍有人仰望星空。', whoCn: '王尔德《温德米尔夫人的扇子》', en: '"We are all in the gutter, but some of us are looking at the stars."', whoEn: 'Oscar Wilde' },
  { cn: '忘了并微笑，远好过记起而悲伤。', whoCn: '克里斯蒂娜·罗塞蒂《记得》', en: '"Better by far you should forget and smile than that you should remember and be sad."', whoEn: 'Christina Rossetti' },
  { cn: '轻轻地走，因为你踩着我的梦。', whoCn: '叶芝《他请他的灵魂去漫步》', en: '"Tread softly because you tread on my dreams."', whoEn: 'Yeats' },
  { cn: '全世界是一个舞台，所有男女皆是演员。', whoCn: '莎士比亚《皆大欢喜》', en: '"All the world\'s a stage, and all the men and women merely players."', whoEn: 'Shakespeare' },
  { cn: '儿童是成人之父。', whoCn: '华兹华斯《我的心欢跃》', en: '"The child is father of the man."', whoEn: 'Wordsworth' },
  { cn: '美的东西是永恒的欢乐。', whoCn: '济慈《恩底弥翁》', en: '"A thing of beauty is a joy for ever."', whoEn: 'Keats' },
  { cn: '一粒沙里看出一个世界。', whoCn: '布莱克《天真的预言》', en: '"To see a world in a grain of sand."', whoEn: 'Blake' },
  { cn: '爱过而失去，胜过从未爱过。', whoCn: '丁尼生《悼念》', en: '"\'Tis better to have loved and lost than never to have loved at all."', whoEn: 'Tennyson' },
  { cn: '走出来的最好办法，永远是穿过它。', whoCn: '弗罗斯特《一条未走的路》', en: '"The best way out is always through."', whoEn: 'Frost' },
  { cn: '每个人的生命都要落些雨，总有些日子要阴暗凄迷。', whoCn: '朗费罗《雨天》', en: '"Into each life some rain must fall, some days must be dark and dreary."', whoEn: 'Longfellow' },
  { cn: '乌鸦答曰：永不复焉。', whoCn: '爱伦·坡《乌鸦》', en: '"Quoth the Raven, \'Nevermore.\'"', whoEn: 'Edgar Allan Poe' },
  { cn: '一切不会再重来，这正是生活甜美之处。', whoCn: '狄金森', en: '"That it will never come again is what makes life so sweet."', whoEn: 'Emily Dickinson' },
  { cn: '东是东，西是西，两者永不相逢。', whoCn: '吉卜林《东西谣》', en: '"East is East, and West is West, and never the twain shall meet."', whoEn: 'Kipling' },
  { cn: '生活有千般美——毫不留情地交换吧，换取一小时的音乐与欢笑的日子。', whoCn: '梯斯黛尔《交换》', en: '"Life is beautiful in a thousand ways — barter without any mercy an hour of music and days of laughter."', whoEn: 'Sara Teasdale' },
  { cn: '你我将比爱更古老。', whoCn: '米蕾', en: '"We will be older than love, you and I."', whoEn: 'Edna St. Vincent Millay' },
  { cn: '我学会了那些痛苦的话语，最平常、最日常的那些。', whoCn: '阿赫玛托娃', en: '"I taught myself the words of pain, the most ordinary and everyday."', whoEn: 'Akhmatova' },
  { cn: '你必须改变你的生活。', whoCn: '里尔克《古老的阿波罗躯干像》', en: '"You must change your life."', whoEn: 'Rilke' },
  { cn: '爱如此短暂，遗忘的冲动如此漫长。', whoCn: '聂鲁达《诗歌二十首·20》', en: '"Love is so short, and the urge to forget is so long."', whoEn: 'Pablo Neruda' },
  { cn: '信念是那只在天未亮时歌唱的鸟。', whoCn: '泰戈尔《飞鸟集》', en: '"Faith is a bird that sings when the dawn is still dark."', whoEn: 'Tagore' },
  { cn: '古池塘，青蛙跃入，水的声音。', whoCn: '松尾芭蕉', en: '"An old pond — a frog leaps in — the sound of water."', whoEn: 'Basho' },
  { cn: '死亡不会再有主宰。', whoCn: '迪伦·托马斯《死亡不会再有主宰》', en: '"And death shall have no dominion."', whoEn: 'Dylan Thomas' },
  { cn: '在一个日夜要你变成别人的世界里，做无人代替的自己，是最艰难的战役。', whoCn: 'e.e. 卡明斯', en: '"To be nobody-but-yourself in a world doing its best to make you everybody else is to fight the hardest battle."', whoEn: 'e.e. cummings' },
  { cn: '到头来，我只知道我宁愿满怀爱意地死去，而不是恐惧。', whoCn: '玛丽·奥利弗《有时》', en: '"In the end, what do I know but that I want to die loving, and not being afraid."', whoEn: 'Mary Oliver' },
  { cn: '人之所以为人，只因人本身。', whoCn: '彭斯《对人世》', en: '"A man\'s a man for a\' that."', whoEn: 'Burns' },
  { cn: '忽必烈汗在上都曾下令建造一座辉煌的享乐宫。', whoCn: '柯勒律治《忽必烈汗》', en: '"In Xanadu did Kubla Khan a stately pleasure-dome decree."', whoEn: 'Coleridge' },
  { cn: '移动的手指写下，写过了，便移开。', whoCn: '莪默·伽亚谟《鲁拜集》（菲茨杰拉德译）', en: '"The moving finger writes, and, having writ, moves on."', whoEn: 'Omar Khayyam / Fitzgerald' },
  { cn: '失去的艺术不难掌握。', whoCn: '伊丽莎白·毕肖普《一种艺术》', en: '"The art of losing isn\'t hard to master."', whoEn: 'Elizabeth Bishop' },
  { cn: '美只是我们刚好还能承受的恐怖之始。', whoCn: '里尔克《杜伊诺哀歌》', en: '"For beauty is nothing but the beginning of terror, which we are still just able to endure."', whoEn: 'Rilke' },
  { cn: '时间是我所由构成的材质。', whoCn: '帕斯《孤独的迷宫》', en: '"Time is the substance of which I am made."', whoEn: 'Octavio Paz' },
  { cn: '必须必须发生，火花必须从枯木里飞起。', whoCn: '米沃什《必须》', en: '"A must must happen. A spark must fly from the dead wood."', whoEn: 'Czesław Miłosz' },
  { cn: '他们都确信，是一腔突如其来的热情把他们连在一起。', whoCn: '辛波斯卡《一见钟情》', en: '"They are both convinced that a sudden passion joined them."', whoEn: 'Szymborska' },
  { cn: '在这大地上，有值得活着的东西：阳光，某些诗人的话，黎明前收割的痕迹。', whoCn: '达尔维什《在这大地上》', en: '"On this earth there is that which deserves life: the sun, the words of certain poets, the traces of the harvest before dawn."', whoEn: 'Mahmoud Darwish' },
  { cn: '我在料理身后事：我死去，樱桃树正开花。', whoCn: '希克梅特', en: '"I am setting my affairs in order. I die and the cherry trees are flowering."', whoEn: 'Nâzım Hikmet' },
  { cn: '我曾爱过你：爱情，也许，还没有完全从我心里消逝。', whoCn: '普希金《我曾爱过你》', en: '"I loved you: love, perhaps, not wholly faded in my soul."', whoEn: 'Pushkin' },
  { cn: '绿啊，我多么爱你这绿。绿的风，绿的树枝。', whoCn: '洛尔迦《梦游谣》', en: '"Green, how I want you green. Green wind, green branches."', whoEn: 'Lorca' },
  { cn: '走路的人，世上本没有路；路是走出来的。', whoCn: '马查多《流浪者之歌》', en: '"Walker, there is no path; the path is made by walking."', whoEn: 'Machado' },
  { cn: '牵牛花开——水桶被缠住了。', whoCn: '千代女', en: '"Morning glory! The well-bucket is tangled in it."', whoEn: 'Chiyo-ni' },
  { cn: '这露之世，确是露之世，然而——然而。', whoCn: '小林一茶', en: '"This world of dew is a world of dew, and yet, and yet."', whoEn: 'Issa' },
  { cn: '你的孩子不是你的孩子，他们是生命对自身渴望而来的儿女。', whoCn: '纪伯伦《先知·孩子》', en: '"Your children are not your children. They are the sons and daughters of Life\'s longing for itself."', whoEn: 'Kahlil Gibran' },
  { cn: '米拉波桥下，塞纳水流淌，我们的爱也该随之流淌吗？', whoCn: '阿波利奈尔《米拉波桥》', en: '"Under the bridge of Mirabeau flows the Seine, and must our love flow too?"', whoEn: 'Apollinaire' },
  { cn: '我是另一个人。', whoCn: '兰波《致保罗·德梅尼》', en: '"I is an other."', whoEn: 'Rimbaud' },
  { cn: '要一直沉醉——醉于酒、于诗、于德行，随你所好。', whoCn: '波德莱尔《沉醉》', en: '"Be always drunk. In wine, in poetry, or in virtue, as you prefer."', whoEn: 'Baudelaire' },
  { cn: '我们总是太不珍惜那些幸福的日子。', whoCn: '阿赫玛托娃', en: '"We don\'t value enough the days of happiness."', whoEn: 'Akhmatova' },
  { cn: '世间无事发生两次，因此一切如同不曾发生。', whoCn: '辛波斯卡《无两次》', en: '"Nothing in the world happens twice, and so nothing happens at all."', whoEn: 'Szymborska' },
  { cn: '在我们自认为正确的地方，春天永远不会长出花来。', whoCn: '阿米亥《我们总在某件事上正确》', en: '"From the place where we are right, flowers will never grow in the spring."', whoEn: 'Yehuda Amichai' },
  { cn: '有人说骑兵、船队是地上最美的；我说，是我们所爱。', whoCn: '萨福 残篇16', en: '"Some say an army of horsemen, others of ships, is the fairest thing on earth; but I say it is what we love."', whoEn: 'Sappho' },
  { cn: '深邃如酒的海，玫瑰指尖的黎明。', whoCn: '荷马《奥德赛》', en: '"The wine-dark sea… and rose-fingered Dawn."', whoEn: 'Homer' },
  { cn: '时间，吞噬万物者。', whoCn: '奥维德《变形记》', en: '"Time, the devourer of all things."', whoEn: 'Ovid' },
  { cn: '我们活着，恋爱吧，我的莱斯比亚，把老头们的闲话全部不理。', whoCn: '卡图卢斯《歌集·5》', en: '"Let us live, my Lesbia, and love, and all the gossip of old men ignore."', whoEn: 'Catullus' },
  { cn: '抓住今天，对明天指望越少越好。', whoCn: '贺拉斯《歌集》', en: '"Seize the day, trusting in tomorrow the least."', whoEn: 'Horace' },
  { cn: '爱征服一切，我们也向爱屈服吧。', whoCn: '维吉尔《牧歌·10》', en: '"Love conquers all; let us too yield to love."', whoEn: 'Virgil' },
  { cn: '我不安宁，也不存希望去求安宁；我在燃烧，又冷得像冰。', whoCn: '彼特拉克《歌集·132》', en: '"I find no peace, and I have no hope to pray for it; I burn, and I am as cold as ice."', whoEn: 'Petrarch' },
  { cn: '试着去爱那些问题本身，像爱上了锁的房间，或一本极陌生语言写的书。', whoCn: '里尔克《给一个青年诗人的信》', en: '"Try to love the questions themselves, like closed rooms or books written in a very foreign language."', whoEn: 'Rilke' },
  { cn: '群树之巅一片寂静，林间鸟儿无声；不久，你也将安息。', whoCn: '歌德《漫游者夜歌》', en: '"Over all the treetops there is quiet; the birds are silent in the forest; soon you too will rest."', whoEn: 'Goethe' },
  { cn: '人充满劳绩，但还诗意地栖居在这片大地上。', whoCn: '荷尔德林', en: '"Full of merit, yet poetically, man dwells on this earth."', whoEn: 'Hölderlin' },
  { cn: '我在暴力的年代里歌唱，那是关于一个半死的时代的歌。', whoCn: '布莱希特《致后人》', en: '"In the middle of times of violence, I sing. About a half-dead time is that song."', whoEn: 'Brecht' },
  { cn: '生命里有打击，那么可怕的打击……我不知道。', whoCn: '巴列霍《黑色的信使》', en: '"There are blows in life — so terrible blows… I do not know."', whoEn: 'César Vallejo' },
  { cn: '说吧，你的声音依然自由。', whoCn: '艾孜《说吧》', en: '"Speak, for your voice is still free."', whoEn: 'Faiz Ahmad Faiz' },
  { cn: '夏天的飞鸟，飞到我的窗前歌唱，又飞走了。', whoCn: '泰戈尔《飞鸟集》', en: '"Stray birds of summer come to my window to sing and fly away."', whoEn: 'Tagore' },
  { cn: '美人的死是永恒的。', whoCn: '史蒂文斯《彼得·昆斯演奏大键琴》', en: '"The death of a beauty is perpetual."', whoEn: 'Wallace Stevens' },
  { cn: '在观念与现实之间，在动作与行为之间，落下了影子。', whoCn: '艾略特《空心人》', en: '"Between the idea and the reality, between the motion and the act, falls the Shadow."', whoEn: 'T.S. Eliot' },
  { cn: '他是我的北，我的南，我的东与西。', whoCn: '奥登《哀歌布鲁斯》', en: '"He is my North, my South, my East and West."', whoEn: 'W.H. Auden' },
  { cn: '爱那个曾是你在镜中的陌生人。', whoCn: '沃尔科特《爱后之爱》', en: '"Love the stranger who was your self."', whoEn: 'Derek Walcott' },
  { cn: '我要再多活一会儿——我说，我要活下去。', whoCn: '萨比内斯《活下去》', en: '"I am going to live a little more — I am going to live, I say."', whoEn: 'Jaime Sabines' },
  { cn: '活着不是玩笑——不是玩笑，不是玩笑。', whoCn: '希克梅特', en: '"Living is no joke: not a joke, not a joke."', whoEn: 'Nâzım Hikmet' },
  { cn: '你是人，便担得起；你在世上，而世上之事皆属人。', whoCn: '约热夫《在世上》', en: '"If you are a human being, you\'ll bear it; you are on earth, and what\'s on earth is human."', whoEn: 'Attila József' },
  { cn: '翠鸟衔住火焰，蜻蜓曳出火光。', whoCn: '霍普金斯《翠鸟》', en: '"As kingfishers catch fire, dragonflies draw flame."', whoEn: 'Gerard Manley Hopkins' },
  { cn: '没有人是一座孤岛，可以自全；每个人都是大陆的一片。', whoCn: '多恩《紧急时刻的冥想》', en: '"No man is an island, entire of itself; every man is a piece of the continent."', whoEn: 'John Donne' },
  { cn: '我是我命运的主人，我是我灵魂的船长。', whoCn: '亨利《不可征服》', en: '"I am the master of my fate, I am the captain of my soul."', whoEn: 'William Ernest Henley' },
  { cn: '我听见美国在歌唱，听见那些各色各样的颂歌。', whoCn: '惠特曼《我听见美国在歌唱》', en: '"I hear America singing, the varied carols I hear."', whoEn: 'Walt Whitman' },
  { cn: '一个被推迟的梦想会怎样？它会爆炸吗？', whoCn: '休斯《哈莱姆》', en: '"What happens to a dream deferred? Does it explode?"', whoEn: 'Langston Hughes' },
  { cn: '会有柔和的雨和泥土的气息，会有燕子在湿润的天空啼笑。', whoCn: '梯斯黛尔《柔和的雨将来》', en: '"There will come soft rains and the smell of the ground, and swallows crying, laughing in the wet sky."', whoEn: 'Sara Teasdale' },
  { cn: '犯错人皆难免，宽恕则属超凡。', whoCn: '蒲柏《批评论》', en: '"To err is human, to forgive, divine."', whoEn: 'Alexander Pope' },
  { cn: '那些只站立守候的人，也同样在侍奉。', whoCn: '弥尔顿《论失明》', en: '"They also serve who only stand and wait."', whoEn: 'Milton' },
  { cn: '每当我看见天上的彩虹，我的心便欢跃。', whoCn: '华兹华斯《我的心欢跃》', en: '"My heart leaps up when I behold a rainbow in the sky."', whoEn: 'Wordsworth' },
  { cn: '孤独啊，孤独，万般孤独，在浩瀚无垠的大海上！', whoCn: '柯勒律治《古舟子咏》', en: '"Alone, alone, all, all alone, alone on a wide wide sea!"', whoEn: 'Coleridge' },
  { cn: '除了平静，别无欢乐。', whoCn: '拜伦《海盗》', en: '"There is no joy but calm."', whoEn: 'Byron' },
  { cn: '冬天来了，春天还会远吗？', whoCn: '雪莱《西风颂》', en: '"If Winter comes, can Spring be far behind?"', whoEn: 'Shelley' },
  { cn: '我怎样爱你？让我数数方式。', whoCn: '伊丽莎白·巴雷特·勃朗宁《葡萄牙人十四行诗·43》', en: '"How do I love thee? Let me count the ways."', whoEn: 'E.B. Browning' },
  { cn: '当我二十一岁，听一位聪明人讲。', whoCn: '豪斯曼《当我二十一岁》', en: '"When I was one-and-twenty, I heard a wise man say."', whoEn: 'A.E. Housman' },
  { cn: '为这些如牲口般死去的人，谁来鸣送钟？', whoCn: '欧文《为命定青年而作的赞美诗》', en: '"What passing-bells for these who die as cattle?"', whoEn: 'Wilfred Owen' },
  { cn: '我必须再下到海去，到孤独的海与天空。', whoCn: '梅斯菲尔德《海恋》', en: '"I must go down to the seas again, to the lonely sea and the sky."', whoEn: 'Masefield' },
  { cn: '当四月以甘霖刺穿三月的干旱。', whoCn: '乔叟《坎特伯雷故事集》', en: '"Whan that Aprille with his shoures soote the drought of March is pierced."', whoEn: 'Chaucer' },
  { cn: '六百勇士冲进死亡之谷。', whoCn: '丁尼生《轻骑兵旅的冲锋》', en: '"Into the valley of Death rode the six hundred."', whoEn: 'Tennyson' },
  { cn: '与我一同老去！最好的尚未到来。', whoCn: '勃朗宁《拉比·本·以斯拉》', en: '"Grow old along with me! The best is yet to be."', whoEn: 'Robert Browning' },
  { cn: '心，生来就是为了心碎。', whoCn: '王尔德《理想的丈夫》', en: '"The heart was made to be broken."', whoEn: 'Oscar Wilde' },
  { cn: '在我苦难的尽头，有一扇门。', whoCn: '格丽克《新生》', en: '"At the end of my suffering there was a door."', whoEn: 'Louise Glück' },
  { cn: '我们真酷。我们逃学。我们深夜流连。', whoCn: '格温多琳·布鲁克斯《我们真酷》', en: '"We real cool. We left school. We lurk late."', whoEn: 'Gwendolyn Brooks' },
  { cn: '若必须死，不像猪罗被猎犬驱赶。', whoCn: '克劳德·麦凯《如果我们必须死》', en: '"If we must die, let it not be like pigs, rustled out by hounds."', whoEn: 'Claude McKay' },
  { cn: '比历史学家的地图更精细的，是心灵的地图。', whoCn: 'H.D.《海上花园》', en: '"More delicate than the historians\' are the maps of the heart."', whoEn: 'H.D.' },
  { cn: '死亡是美的母亲。', whoCn: '史蒂文斯《星期天的早晨》', en: '"Death is the mother of beauty."', whoEn: 'Wallace Stevens' },
  { cn: '如此之多，系于一辆红色的手推车——雨水釉亮，傍着白鸡。', whoCn: '威廉·卡洛斯·威廉斯《红色的手推车》', en: '"So much depends upon a red wheel barrow glazed with rain water beside the white chickens."', whoEn: 'William Carlos Williams' },
  { cn: '我醒着入睡，把醒来放得缓慢，把睡中的事放慢。', whoCn: '罗特克《醒来》', en: '"The waking is slow, and I take my waking slow."', whoEn: 'Theodore Roethke' },
  { cn: '诗不该有意义，而是存在本身。', whoCn: '麦克利什《诗艺》', en: '"A poem should not mean but be."', whoEn: 'Archibald MacLeish' },
  { cn: '我吻过谁的唇，在哪儿，为什么，我全已忘记。', whoCn: '米蕾《十四行诗·31》', en: '"What lips my lips have kissed, and where, and why, I have forgotten entirely."', whoEn: 'Edna St. Vincent Millay' },
  { cn: '若满是奔忙，连驻足凝视的工夫都没有，这生命算什么？', whoCn: '戴维斯《闲暇》', en: '"What is this life if, full of care, we have no time to stand and stare?"', whoEn: 'W.H. Davies' },
  { cn: '啊，爱人，让我们彼此真诚！', whoCn: '阿诺德《多佛海滩》', en: '"Ah, love, let us be true to one another!"', whoEn: 'Matthew Arnold' },
  { cn: '酒与玫瑰的日子，并不长久。', whoCn: '道森《非我昔日游冶之君王》', en: '"They are not long, the days of wine and roses."', whoEn: 'Ernest Dowson' },
  { cn: '我的真爱拥有我的心，我拥有她的。', whoCn: '锡德尼《爱情歌》', en: '"My true love hath my heart, and I have his."', whoEn: 'Sir Philip Sidney' },
  { cn: '多少花朵为无人看见而羞红，把芬芳浪费在荒野的空气里。', whoCn: '格雷《墓园挽歌》', en: '"Full many a flower is born to blush unseen, and waste its sweetness on the desert air."', whoEn: 'Thomas Gray' },
  { cn: '若我不更爱荣誉，便不能更爱你。', whoCn: '拉夫莱斯《卢卡斯塔，出征时》', en: '"I could not love thee (Dear) much more, loved I not Honor more."', whoEn: 'Richard Lovelace' },
  { cn: '美丽的水仙，我们哭泣看你们去得这样匆匆。', whoCn: '赫里克《给水仙》', en: '"Fair daffodils, we weep to see you haste away so soon."', whoEn: 'Robert Herrick' },
  { cn: '春天，甜蜜的春天，是一年最宜人的时光。', whoCn: '纳什《春》', en: '"Spring, the sweet spring, is the year\'s pleasant prime."', whoEn: 'Thomas Nashe' },
  { cn: '有一天我在沙滩写下她的名，浪来了，把它洗去。', whoCn: '斯宾塞《小爱神·75》', en: '"One day I wrote her name upon the strand, but came the waves and washed it away."', whoEn: 'Spenser' },
  { cn: '来与我同住，做我的爱人，我们将历尽一切欢愉。', whoCn: '马洛《热情的牧羊人致爱人》', en: '"Come live with me and be my love, and we will all the pleasures prove."', whoEn: 'Marlowe' },
  { cn: '只用你的眼睛为我祝酒，我便用我的眼睛回敬。', whoCn: '琼森《致西莉亚》', en: '"Drink to me only with thine eyes, and I will pledge with mine."', whoEn: 'Ben Jonson' },
  { cn: '她脸上有一座花园，玫瑰与紫罗兰都在那里生长。', whoCn: '坎皮恩《她脸上有一座花园》', en: '"There is a garden in her face, where roses are and violets also grow."', whoEn: 'Thomas Campion' },
  { cn: '我们门第与地位的荣华是影子，不是实体。', whoCn: '雪莉《死亡是平等的》', en: '"The glories of our blood and state are shadows, not substantial things."', whoEn: 'James Shirley' },
  { cn: '我的爱如热病，总有所渴想。', whoCn: '沃勒《我的爱如热病》', en: '"My love is as a fever, longing still."', whoEn: 'Edmund Waller' },
  { cn: '你为什么这样苍白，痴心的爱人？请问，为什么？', whoCn: '萨克林《婚礼歌谣》', en: '"Why so pale and wan, fond lover? Prithee, why so pale?"', whoEn: 'Sir John Suckling' },
  { cn: '我的船满载遗忘，在夜里穿行于尖刻的海。', whoCn: '怀亚特《我的船》', en: '"My galley charged with forgetfulness, through sharp seas, in the night works goes."', whoEn: 'Thomas Wyatt' },
  { cn: '既然没有办法，来，吻别然后分手。', whoCn: '德雷顿《 Ideas ·62》', en: '"Since there\'s no help, come let us kiss and part."', whoEn: 'Michael Drayton' },
  { cn: '叶子渐少，静默伫立，寂静停在空气里，湖也停住。', whoCn: '爱德华·托马斯《阿兹莱斯特罗普》', en: '"The leaves decreased, the silence stood, and stillness stood in the air, and the lake stood still."', whoEn: 'Edward Thomas' },
  { cn: '他们不会老去，像我们这些留下的人。', whoCn: '宾扬《为阵亡者》', en: '"They shall grow not old, as we that are left grow old."', whoEn: 'Laurence Binyon' },
  { cn: '佛兰德斯的田野上罂粟开放，十字架间一排又一排。', whoCn: '麦克雷《佛兰德斯的田野》', en: '"In Flanders fields the poppies blow between the crosses, row on row."', whoEn: 'John McCrae' },
  { cn: '有人在吗？旅客说；没有人回答。', whoCn: '德·拉·梅尔《倾听者》', en: '"Is there anybody there? said the traveller, and answered no one."', whoEn: 'Walter de la Mare' },
  { cn: '我不是在挥手，我是在溺水。', whoCn: '斯蒂维·史密斯《不是挥手而是溺水》', en: '"Not waving but drowning."', whoEn: 'Stevie Smith' },
  { cn: '它穿过火焰大步走，仿佛穿过许多危险，仿佛世上已无栏杆。', whoCn: '特德·休斯《美洲豹》', en: '"He strides through the fire, as if from a great deal of danger, as if the bars had gone from the world."', whoEn: 'Ted Hughes' },
  { cn: '我们行进，行进，带来面包与玫瑰的美好日子。', whoCn: '奥本海姆《面包与玫瑰》', en: '"As we come marching, marching, we bring the beautiful days of bread and roses."', whoEn: 'James Oppenheim' },
  { cn: '那些晚祷的钟！它们鸣了多少死者。', whoCn: '托马斯·摩尔《那些晚钟》', en: '"Those evening bells! how many their mingling tells of the dead."', whoEn: 'Thomas Moore' },
  { cn: '发光的未必都是金子。', whoCn: '莎士比亚《威尼斯商人》', en: '"All that glisters is not gold."', whoEn: 'Shakespeare' },
  { cn: '因为我不曾停步等死神，他便仁慈地停下等我。', whoCn: '狄金森《因为我不能停步等候死亡》', en: '"Because I could not stop for Death, he kindly stopped for me."', whoEn: 'Emily Dickinson' },
  { cn: '我歌唱带电的肉体。', whoCn: '惠特曼《我歌唱带电的肉体》', en: '"I sing the body electric."', whoEn: 'Walt Whitman' },
  { cn: '很多很多年以前，在海边的一个王国，住着一位你或许知道的少女，名叫安娜贝尔·李。', whoCn: '爱伦·坡《安娜贝尔·李》', en: '"It was many and many a year ago, in a kingdom by the sea, that a maiden there lived whom you may know by the name of Annabel Lee."', whoEn: 'Edgar Allan Poe' },
  { cn: '自然最初的绿是黄金，也是最难留住的色。', whoCn: '弗罗斯特《金花难留》', en: '"Nature\'s first green is gold, her hardest hue to hold."', whoEn: 'Frost' },
  { cn: '林边漆黑深幽，睡前还有几英里路，睡前还有几英里路。', whoCn: '弗罗斯特《雪夜林边驻马》', en: '"And miles to go before I sleep, and miles to go before I sleep."', whoEn: 'Frost' },
  { cn: '人群中这些面孔的幽灵；湿黑枝上的花瓣。', whoCn: '庞德《在地铁站》', en: '"The apparition of these faces in the crowd; petals on a wet, black bough."', whoEn: 'Ezra Pound' },
  { cn: '时间是我们燃烧于其中的火。', whoCn: '施瓦茨《编年史》', en: '"Time is the fire in which we burn."', whoEn: 'Delmore Schwartz' },
  { cn: '万物皆有裂痕，那是光照进来的地方。', whoCn: '科恩《颂歌》', en: '"There is a crack in everything, that\'s how the light gets in."', whoEn: 'Leonard Cohen' },
  { cn: '要求吧：健全的精神寓于健全的身体。', whoCn: '尤维纳利斯《讽刺诗·10》', en: '"A sound mind in a sound body."', whoEn: 'Juvenal' },
  { cn: '我不喜欢你，也说不出为什么——你只是臭得受不了。', whoCn: '马提亚尔《铭诗集》', en: '"I don\'t like you, and I can\'t tell why: you just stink, that\'s all."', whoEn: 'Martial' },
  { cn: '等我，我就回来——但一开始就要等，不是从另一些等待里，不是从等信、等归期的那种等待里。', whoCn: '西蒙诺夫《等着我》', en: '"Wait for me, and I\'ll come back. Wait, but not from among the letters and the days; wait when others would have forgotten."', whoEn: 'Konstantin Simonov' },
  { cn: '不会有新的土地，不会有别的海；这城市将跟着你。', whoCn: '卡瓦菲斯《城市》', en: '"You will find no new lands, you will find no other seas. The city will follow you."', whoEn: 'Cavafy' },
  { cn: '蜡烛在桌上燃着，蜡烛燃着。', whoCn: '帕斯捷尔纳克《冬夜》', en: '"The candle burned on the table, the candle burned."', whoEn: 'Boris Pasternak' },
  { cn: '我将建起一座比金属更持久的纪念碑。', whoCn: '普希金《纪念碑》', en: '"I shall raise a monument more lasting than brass."', whoEn: 'Pushkin' },
  { cn: '一叶航船向风暴索求！它在风暴里丢了什么？在平静的海里又寻求什么？', whoCn: '莱蒙托夫《帆》', en: '"A beautiful boat asks a storm! What did he find in a storm? And what does he seek in a calm sea?"', whoEn: 'Lermontov' },
  { cn: '我们活着，脚下感觉不到国土。', whoCn: '曼德尔施塔姆', en: '"We live, feeling not the country beneath our feet."', whoEn: 'Osip Mandelstam' },
  { cn: '童车里孩子的眼睛，比大人的眼睛更温柔。', whoCn: '茨维塔耶娃', en: '"The eye of a child in a pram is more tender than the eye of an adult."', whoEn: 'Marina Tsvetaeva' },
  { cn: '在泥潭里，在黏液中，你要向夜莺学习。', whoCn: '策兰《图宾根，一月》', en: '"In the mud of the pools, in the slime, shall the nightingale be your teacher."', whoEn: 'Paul Celan' },
  { cn: '每一个开始都蕴含着某种魔力，护佑我们、帮助我们生活。', whoCn: '黑塞《阶段》', en: '"In every beginning there dwells some magic that guards us and helps us live."', whoEn: 'Hermann Hesse' },
  { cn: '唉，我的胸中住着两个灵魂，一个总想同另一个分离。', whoCn: '歌德《浮士德》', en: '"Two souls, alas, dwell in my breast, and each will part from the other."', whoEn: 'Goethe' },
  { cn: '我不知道为什么这样悲伤；一个古老的传说令我着迷。', whoCn: '海涅《罗蕾莱》', en: '"I do not know what it means that I am so sad; an old tale lays me under a spell."', whoEn: 'Heinrich Heine' },
  { cn: '你的声音有我一生那么长，爱人。', whoCn: '卡巴尼《你的声音》', en: '"Your voice is the length of my life, my love."', whoEn: 'Nizar Qabbani' },
  { cn: '骏马、长夜与白皙的手知道我是谁；刀枪、纸张与笔也知道。', whoCn: '穆塔奈比', en: '"The horse, the night, and the white hand know who I am; the sword and the spear, the paper and the pen."', whoEn: 'Al-Mutanabbi' },
  { cn: '我睡不着，没法准备，没法上街——为了全人类的幸福。', whoCn: '奥罕·维利《我睡不着》', en: '"I couldn\'t sleep, I couldn\'t get ready, couldn\'t walk the streets, for the happiness of all humanity."', whoEn: 'Orhan Veli' },
  { cn: '若只剩一人，我将是那一个。', whoCn: '雨果《惩罚集》', en: '"If one remains, I shall be that one."', whoEn: 'Victor Hugo' },
  { cn: '风起……必须努力活下去！', whoCn: '瓦莱里《海滨墓园》', en: '"The wind is rising! ... We must try to live!"', whoEn: 'Paul Valéry' },
  { cn: '音乐先于一切。', whoCn: '魏尔伦《诗艺》', en: '"Music before all else."', whoEn: 'Paul Verlaine' },
  { cn: '这孤独的山丘，对我永远可亲，还有这篱笆，从这一岸遮着远方的地平线。', whoCn: '莱奥帕尔迪《无限》', en: '"Always dear to me was this lonely hill, and this hedge that from one shore hides the far horizon."', whoEn: 'Leopardi' },
  { cn: '在心的大街上，人如枯叶倒落。', whoCn: '翁加雷蒂《士兵》', en: '"In the hearts\' streets, men fall like dry leaves."', whoEn: 'Ungaretti' },
  { cn: '我们给不了你打开世界的公式，也给不了渗入生命最深脉搏的词语。', whoCn: '蒙塔莱《不许我们说出那词语》', en: '"We cannot give you the formula that opens worlds; we cannot give you the word that penetrates where life\'s pulse beats deepest."', whoEn: 'Montale' },
  { cn: '每个人都独自站在大地的心脏上，被一缕阳光穿透——已是黄昏。', whoCn: '夸西莫多《每个人》', en: '"Everyone stands alone at the heart of the earth, pierced by a ray of sun — and it is evening."', whoEn: 'Quasimodo' },
  { cn: '我的灵魂有金色的凉亭，柱子来自亘古。', whoCn: '特朗斯特罗默', en: '"My soul has a golden pavilion with pillars from eternity."', whoEn: 'Tomas Tranströmer' },
  { cn: '我独自一人，整个生命是我的经验。', whoCn: '瑟德格朗', en: '"I am alone, and all life is my experience."', whoEn: 'Edith Södergran' },
  { cn: '一月的一个春日，没有春天，除了雪没有花开。', whoCn: '英格·克里斯滕森《字母表》', en: '"A spring day in January there was no spring, and no blossoms but the snow."', whoEn: 'Inger Christensen' },
  { cn: '世界末日那天，一只蜜蜂在苹果树上飞鸣。', whoCn: '米沃什《世界末日之歌》', en: '"On the day of the end of the world a bee is hovering over the apple tree."', whoEn: 'Czesław Miłosz' },
  { cn: '月亮来到锻炉旁，穿着水仙花的裙撑。', whoCn: '洛尔迦《黑愁谣》', en: '"The moon came to the forge in a bustle of narcissuses."', whoEn: 'Lorca' },
  { cn: '万物皆逝，万物皆留，唯有我们的足迹是路。', whoCn: '马查多《一切皆逝》', en: '"Everything passes and everything remains, but our steps are the trail."', whoEn: 'Machado' },
  { cn: '今夜我能写下最哀伤的诗句。', whoCn: '聂鲁达《二十首情诗·20》', en: '"Tonight I can write the saddest lines."', whoEn: 'Pablo Neruda' },
  { cn: '给我手，我们跳舞；给我手，此刻。', whoCn: '米斯特拉尔《给我手》', en: '"Give me your hand and dance; give me your hand, now."', whoEn: 'Gabriela Mistral' },
  { cn: '青春，神圣的宝藏，你永远离去了。', whoCn: '达里奥《小夜曲》', en: '"Youth, divine treasure, you have gone forever."', whoEn: 'Rubén Darío' },
  { cn: '我心中有世上所有的梦。', whoCn: '佩索阿《烟草店》', en: '"I have in me all the dreams of the world."', whoEn: 'Fernando Pessoa' },
  { cn: '爱是燃烧而看不见的火。', whoCn: '卡蒙斯《爱情是什么》', en: '"Love is a fire that burns and is not seen."', whoEn: 'Camões' },
  { cn: '也许我们不会死，树木说——树木从不说错。', whoCn: '里索斯《也许我们不会死》', en: '"Perhaps we shall not die, say the trees, and the trees are surely right."', whoEn: 'Yannis Ritsos' },
  { cn: '像风落在海上摇动橡树，爱这样摇动我的心。', whoCn: '萨福 残篇', en: '"Like wind falling upon the sea, it shakes the oaks — so love shook my heart."', whoEn: 'Sappho' },
  { cn: '梅花的香气——忽然觉得太阳升起，照进梅林。', whoCn: '与谢芜村', en: '"The plum fragrance — suddenly it feels as though the sun has risen, over the plum grove."', whoEn: 'Buson' },
  { cn: '人类是同一身体的肢体，同出于一个本质与性情。', whoCn: '萨迪《蔷薇园》', en: '"The children of Adam are limbs of one body, of one essence and one nature."', whoEn: 'Saadi' },
  { cn: '本没有目的，我却向往旅程；本没有道路，我却还是旅人。', whoCn: '迦利布', en: '"There was no destination, and yet I longed for a journey; there was no path, and yet I was a traveller."', whoEn: 'Ghalib' },
  { cn: '普拉特罗小而黑，柔软，外面像棉做的。', whoCn: '希梅内斯《普拉特罗和我》', en: '"Platero is small, hairy, soft, and appears to be made of cotton."', whoEn: 'Juan Ramón Jiménez' },
  { cn: '我如公牛而生——为了哀悼与鞭打。', whoCn: '埃尔南德斯《我如公牛》', en: '"Like the bull I was born — for mourning and for blows."', whoEn: 'Miguel Hernández' },
  { cn: '路中央有一块石头，路中央有一块石头，在路中央有一块石头。', whoCn: '德鲁蒙德《路上的石头》', en: '"In the middle of the road a stone; a stone in the middle of the road; in the middle of the road a stone."', whoEn: 'Carlos Drummond de Andrade' },
  { cn: '不要长生——既然是火焰——但要无限，只要它在。', whoCn: '米劳《无限之爱》', en: '"Let it not be immortal, since it is a flame, but let it be infinite while it lasts."', whoEn: 'Vinicius de Moraes' },
  { cn: '我必须绝对——铁路。', whoCn: '兰波《黎明》', en: '"One must be absolute, railway."', whoEn: 'Rimbaud' },
  { cn: '路漫漫其修远兮，吾将上下而求索。', whoCn: '屈原《离骚》', en: '"The road stretches far, endlessly long — up and down, I shall search and seek."', whoEn: 'Qu Yuan' },
  { cn: '蒹葭苍苍，白露为霜。所谓伊人，在水一方。', whoCn: '《诗经·蒹葭》', en: '"The reeds and rushes gray, the white dew turned to frost. The one I long for stands on the far shore."', whoEn: 'Book of Songs' },
  { cn: '桃之夭夭，灼灼其华。', whoCn: '《诗经·桃夭》', en: '"The peach tree, young and tender, its blossoms burning bright."', whoEn: 'Book of Songs' },
  { cn: '我心匪石，不可转也；我心匪席，不可卷也。', whoCn: '《诗经·柏舟》', en: '"My heart is no stone, to be rolled over; my heart is no mat, to be rolled up."', whoEn: 'Book of Songs' },
  { cn: '昔我往矣，杨柳依依。今我来思，雨雪霏霏。', whoCn: '《诗经·采薇》', en: '"When I left, the willows swayed gently; now as I return, the snow falls thick."', whoEn: 'Book of Songs' },
  { cn: '对酒当歌，人生几何？譬如朝露，去日苦多。', whoCn: '曹操《短歌行》', en: '"Before wine one should sing — how long is life? Like the morning dew; the gone days are many and bitter."', whoEn: 'Cao Cao' },
  { cn: '采菊东篱下，悠然见南山。', whoCn: '陶渊明《饮酒·其五》', en: '"Picking chrysanthemums beneath the eastern hedge, at ease I see the southern mountain."', whoEn: 'Tao Yuanming' },
  { cn: '落霞与孤鹜齐飞，秋水共长天一色。', whoCn: '王勃《滕王阁序》', en: '"The sunset glow and the lone wild duck fly together; the autumn waters share one color with the long sky."', whoEn: 'Wang Bo' },
  { cn: '前不见古人，后不见来者。念天地之悠悠，独怆然而涕下。', whoCn: '陈子昂《登幽州台歌》', en: '"Ahead I see not the ancients; behind I see not those to come. Thinking on heaven and earth, vast and endless — alone, I grieve and the tears fall."', whoEn: 'Chen Zi’ang' },
  { cn: '江畔何人初见月？江月何年初照人？', whoCn: '张若虚《春江花月夜》', en: '"By the river, who first ever saw the moon? In what year first did the river moon shine on man?"', whoEn: 'Zhang Ruoxu' },
  { cn: '空山不见人，但闻人语响。', whoCn: '王维《鹿柴》', en: '"Empty hills — no one in sight, only the echo of voices heard."', whoEn: 'Wang Wei' },
  { cn: '劝君更尽一杯酒，西出阳关无故人。', whoCn: '王维《送元二使安西》', en: '"Please drink one more cup of wine — west of Yang Pass there are no old friends."', whoEn: 'Wang Wei' },
  { cn: '夜来风雨声，花落知多少。', whoCn: '孟浩然《春晓》', en: '"In the night, the sound of wind and rain — who knows how many blossoms fell?"', whoEn: 'Meng Haoran' },
  { cn: '山光悦鸟性，潭影空人心。', whoCn: '常建《题破山寺后禅院》', en: '"The mountain light gladdens the birds; the pool’s shadow empties the human heart."', whoEn: 'Chang Jian' },
  { cn: '白发三千丈，缘愁似个长。', whoCn: '李白《秋浦歌》', en: '"White hair three thousand zhang long — my grief is just that long."', whoEn: 'Li Bai' },
  { cn: '抽刀断水水更流，举杯消愁愁更愁。', whoCn: '李白《宣州谢朓楼饯别》', en: '"I draw my sword to cut the water — it flows all the faster; I raise my cup to drown grief — grief grows the more."', whoEn: 'Li Bai' },
  { cn: '今人不见古时月，今月曾经照古人。', whoCn: '李白《把酒问月》', en: '"People today never saw the moon of old; this moon has already shone on the people of old."', whoEn: 'Li Bai' },
  { cn: '国破山河在，城春草木深。', whoCn: '杜甫《春望》', en: '"The country broken, mountains and rivers remain; spring in the city, grass and trees thick."', whoEn: 'Du Fu' },
  { cn: '安得广厦千万间，大庇天下寒士俱欢颜。', whoCn: '杜甫《茅屋为秋风所破歌》', en: '"Could I but get a broad mansion, a thousand rooms, to shelter every poor scholar under heaven, making all faces bright with joy?"', whoEn: 'Du Fu' },
  { cn: '尔曹身与名俱灭，不废江河万古流。', whoCn: '杜甫《戏为六绝句》', en: '"You — bodies and names — will vanish alike; the great rivers flow on forever and ever."', whoEn: 'Du Fu' },
  { cn: '露从今夜白，月是故乡明。', whoCn: '杜甫《月夜忆舍弟》', en: '"The dew turns white from tonight; the moon is brightest in one’s native place."', whoEn: 'Du Fu' },
  { cn: '在天愿作比翼鸟，在地愿为连理枝。', whoCn: '白居易《长恨歌》', en: '"In heaven, may we be birds flying wing to wing; on earth, may we be trees with branches interlocked."', whoEn: 'Bai Juyi' },
  { cn: '千淘万漉虽辛苦，吹尽狂沙始到金。', whoCn: '刘禹锡《浪淘沙》', en: '"Though sifting and straining is bitter toil — blow away the wild sand, and at last the gold."', whoEn: 'Liu Yuxi' },
  { cn: '停车坐爱枫林晚，霜叶红于二月花。', whoCn: '杜牧《山行》', en: '"I stop the carriage, loving the maple woods at evening — frost-bitten leaves redder than the flowers of February."', whoEn: 'Du Mu' },
  { cn: '春蚕到死丝方尽，蜡炬成灰泪始干。', whoCn: '李商隐《无题》', en: '"The silkworm spins its silk only at death; the candle’s tears dry only when it turns to ash."', whoEn: 'Li Shangyin' },
  { cn: '此情可待成追忆，只是当时已惘然。', whoCn: '李商隐《锦瑟》', en: '"This feeling need not wait to become memory — even in that moment it was already a loss."', whoEn: 'Li Shangyin' },
  { cn: '问君能有几多愁？恰似一江春水向东流。', whoCn: '李煜《虞美人》', en: '"You ask how much grief I have? It is just a river of spring water flowing east."', whoEn: 'Li Yu' },
  { cn: '无可奈何花落去，似曾相识燕归来。', whoCn: '晏殊《浣溪沙》', en: '"Helplessly the flowers fall away; like someone familiar, the swallows return."', whoEn: 'Yan Shu' },
  { cn: '庭院深深深几许，杨柳堆烟，帘幕无重数。', whoCn: '欧阳修《蝶恋花》', en: '"The courtyard deep — how deep? Willows piled in mist; curtains in countless layers."', whoEn: 'Ouyang Xiu' },
  { cn: '衣带渐宽终不悔，为伊消得人憔悴。', whoCn: '柳永《蝶恋花》', en: '"The sash grows loose, yet I never regret — for her I waste away, and it is worth it."', whoEn: 'Liu Yong' },
  { cn: '碧云天，黄叶地，秋色连波，波上寒烟翠。', whoCn: '范仲淹《苏幕遮》', en: '"Blue clouds in the sky, yellow leaves on the ground; autumn’s colors spread to the waves, cold mist green upon the water."', whoEn: 'Fan Zhongyan' },
  { cn: '不畏浮云遮望眼，自缘身在最高层。', whoCn: '王安石《登飞来峰》', en: '"I fear not the floating clouds that hide my sight — for I stand on the highest tier."', whoEn: 'Wang Anshi' },
  { cn: '人有悲欢离合，月有阴晴圆缺，此事古难全。但愿人长久，千里共婵娟。', whoCn: '苏轼《水调歌头》', en: '"Men have sorrow and joy, meeting and parting; the moon darkens, brightens, waxes, wanes — never perfect since old. May we all live long, sharing her beauty a thousand miles apart."', whoEn: 'Su Shi' },
  { cn: '大江东去，浪淘尽，千古风流人物。', whoCn: '苏轼《念奴娇·赤壁怀古》', en: '"The great river goes east; its waves wash away, in time, all the heroes of a thousand ages."', whoEn: 'Su Shi' },
  { cn: '不识庐山真面目，只缘身在此山中。', whoCn: '苏轼《题西林壁》', en: '"You cannot know Lu Mountain’s face — only because you are inside this mountain."', whoEn: 'Su Shi' },
  { cn: '人生到处知何似，应似飞鸿踏雪泥。', whoCn: '苏轼《和子由渑池怀旧》', en: '"What is life’s going to and fro? Like a wild goose pressing tracks in the snow."', whoEn: 'Su Shi' },
  { cn: '桃李春风一杯酒，江湖夜雨十年灯。', whoCn: '黄庭坚《寄黄几复》', en: '"Peach and plum blossoms, spring wind, a cup of wine; lakes and rivers, night rain, a lamp ten years."', whoEn: 'Huang Tingjian' },
  { cn: '两情若是久长时，又岂在朝朝暮暮。', whoCn: '秦观《鹊桥仙》', en: '"If two hearts last forever, why need they be together morning and night?"', whoEn: 'Qin Guan' },
  { cn: '知否，知否？应是绿肥红瘦。', whoCn: '李清照《如梦令》', en: '"Do you know, do you know? It should be green growing rich, red growing thin."', whoEn: 'Li Qingzhao' },
  { cn: '此情无计可消除，才下眉头，却上心头。', whoCn: '李清照《一剪梅》', en: '"This feeling cannot be undone: it falls from the brow only to rise again in the heart."', whoEn: 'Li Qingzhao' },
  { cn: '山重水复疑无路，柳暗花明又一村。', whoCn: '陆游《游山西村》', en: '"Hills upon hills, waters upon waters — no road, it seems; dark willows, bright flowers — another village."', whoEn: 'Lu You' },
  { cn: '小荷才露尖尖角，早有蜻蜓立上头。', whoCn: '杨万里《小池》', en: '"The small lotus has just shown its pointed edge — already a dragonfly stands upon it."', whoEn: 'Yang Wanli' },
  { cn: '问渠那得清如许？为有源头活水来。', whoCn: '朱熹《观书有感》', en: '"How is it so clear, that channel? Because living water comes from the source."', whoEn: 'Zhu Xi' },
  { cn: '众里寻他千百度。蓦然回首，那人却在，灯火阑珊处。', whoCn: '辛弃疾《青玉案·元夕》', en: '"In the crowd I sought her a thousand times. Turning suddenly, there she is — where the lantern light is dim."', whoEn: 'Xin Qiji' },
  { cn: '问世间，情为何物，直教生死相许。', whoCn: '元好问《摸鱼儿》', en: '"Ask the world: what is love, that it makes living and dying promise each other?"', whoEn: 'Yuan Haowen' },
  { cn: '醉后不知天在水，满船清梦压星河。', whoCn: '唐温如《题龙阳县青草湖》', en: '"Drunk, I did not know the sky was in the water — a boatful of clear dreams weighed on the River of Stars."', whoEn: 'Tang Wenru' },
  { cn: '人生若只如初见，何事秋风悲画扇。', whoCn: '纳兰性德《木兰花令》', en: '"If life were only like first meeting, what would make the autumn fan grieve in the wind?"', whoEn: 'Nalan Xingde' },
  { cn: '落红不是无情物，化作春泥更护花。', whoCn: '龚自珍《己亥杂诗》', en: '"Fallen petals are not heartless things — becoming spring mud, they still guard the flowers."', whoEn: 'Gong Zizhen' },
  { cn: '天意从来高难问，况人情老易悲难更。', whoCn: '张元干《贺新郎》', en: '"Heaven’s will is ever too high to question; and human feeling, old, grieves easily, hard to change."', whoEn: 'Zhang Yuangan' },
  { cn: '暖风熏得游人醉，直把杭州作汴州。', whoCn: '林升《题临安邸》', en: '"The warm wind drunks the sightseers — they take Hangzhou for Kaifeng itself."', whoEn: 'Lin Sheng' },
  { cn: '我挥一挥衣袖，不带走一片云彩。', whoCn: '徐志摩《再别康桥》', en: '"I wave my sleeve, waving goodbye — I will not take away a single cloud."', whoEn: 'Xu Zhimo' },
  { cn: '你站在桥上看风景，看风景的人在楼上看你。', whoCn: '卞之琳《断章》', en: '"You stand on the bridge watching the scenery; someone in a building watches you, the scenery."', whoEn: 'Bian Zhilin' },
  { cn: '卑鄙是卑鄙者的通行证，高尚是高尚者的墓志铭。', whoCn: '北岛《回答》', en: '"Baseness is the baseness-blessed’s passport; nobility, the noble one’s tombstone."', whoEn: 'Bei Dao' },
  { cn: '黑夜给了我黑色的眼睛，我却用它寻找光明。', whoCn: '顾城《一代人》', en: '"The dark night gave me its dark eyes, with which I look for the light."', whoEn: 'Gu Cheng' },
  { cn: '面朝大海，春暖花开。', whoCn: '海子《面朝大海，春暖花开》', en: '"Facing the sea, spring warm, flowers blooming."', whoEn: 'Hai Zi' },
  { cn: '你是一树一树的花开，是燕在梁间呢喃——你是爱，是暖，是希望，你是人间的四月天！', whoCn: '林徽因《你是人间的四月天》', en: '"You are the blossoms tree upon tree, swallows murmuring beneath the beams — you are love, warmth, hope; you are April in this human world."', whoEn: 'Lin Huiyin' },
  { cn: '我打江南走过，那等在季节里的容颜如莲花的开落。', whoCn: '郑愁予《错误》', en: '"I walk through Jiangnan; the face waiting through the seasons blooms and falls like lotus."', whoEn: 'Zheng Chouyu' },
  { cn: '生命诚可贵，爱情价更高。若为自由故，二者皆可抛。', whoCn: '裴多菲《自由与爱情》（殷夫译）', en: '"Life is dear, love dearer still; for freedom’s sake I give up both."', whoEn: 'Petőfi' },
  { cn: '我感到自己像一位守望星空的人，当一颗新的行星游入他的视野。', whoCn: '济慈《初读查普曼译荷马有感》', en: '"Then felt I like some watcher of the skies, when a new planet swims into his ken."', whoEn: 'Keats' },
  { cn: '这世界与我们太不相干；早晚如此，得与失间，我们把生命糟蹋殆尽。', whoCn: '华兹华斯《这世界与我们》', en: '"The world is too much with us; late and soon, getting and spending, we lay waste our powers."', whoEn: 'Wordsworth' },
  { cn: '从前和我一起踢球的那支队，如今还在耕地吗？', whoCn: '豪斯曼《远方》', en: '"Is my team ploughing, that I used to play with?"', whoEn: 'A.E. Housman' },
  { cn: '你嘴角的笑是死去的东西，还活着，却有力气去死。', whoCn: '哈代《中性音调》', en: '"The smile on your mouth was the deadest thing alive enough to have strength to die."', whoEn: 'Thomas Hardy' },
  { cn: '现在，感谢上帝，祂把我们配上了此刻。', whoCn: '布鲁克《大战，一九一四》', en: '"Now, God be thanked Who has matched us with His hour."', whoEn: 'Rupert Brooke' },
  { cn: '每个人都突然唱起歌来。', whoCn: '萨松《抑制》', en: '"Everyone suddenly burst out singing."', whoEn: 'Siegfried Sassoon' },
  { cn: '雨还在落，黑如我神的世界，无边无际。', whoCn: '西特韦尔《雨还在落》', en: '"Still falls the rain, dark as the world of my God, unlimited."', whoEn: 'Edith Sitwell' },
  { cn: '重要的不是未来，也不是过去，而是发光的脉搏。', whoCn: '麦克尼斯《总结》', en: '"It is not the future that matters nor the past, but the shining pulse."', whoEn: 'Louis MacNeice' },
  { cn: '我虚度了我的一生。', whoCn: '詹姆斯·赖特《祝福》', en: '"I have wasted my life."', whoEn: 'James Wright' },
  { cn: '你的缺席穿过我，像线穿过针。我所做的一切，都缝上了它的颜色。', whoCn: '默温《分离》', en: '"Your absence has gone through me like thread through a needle. Everything I do is stitched with its color."', whoEn: 'W.S. Merwin' },
  { cn: '黑暗的速度是一种黑暗，它以单一的黑暗移动。', whoCn: '鲁凯瑟《黑暗的速度》', en: '"The speed of darkness is one dark; it moves at the speed of a single darkness."', whoEn: 'Muriel Rukeyser' },
  { cn: '所有新的思想都在谈失去。在这方面，它和所有旧的思想一样。', whoCn: '莱文《拉古尼塔斯的冥想》', en: '"All the new thinking is about loss. In this it resembles all the old thinking."', whoEn: 'Philip Levine' },
  { cn: '为了每一次伤害，开出一千朵花。', whoCn: '爱默生《地母》', en: '"For every injury a thousand flowers."', whoEn: 'Emerson' },
  { cn: '我走进林中，因为我想从容地生活。', whoCn: '梭罗《瓦尔登湖》', en: '"I went to the woods because I wished to live deliberately."', whoEn: 'Thoreau' },
  { cn: '我的灵魂不是懦弱的，不是这个世界风暴之球里的颤抖者。', whoCn: '艾米莉·勃朗特《最后之句》', en: '"No coward soul is mine, no trembler in the world’s storm-troubled sphere."', whoEn: 'Emily Brontë' },
  { cn: '教导我，我的神和王，在万物中看见祢。', whoCn: '赫伯特《仙丹》', en: '"Teach me, my God and King, in all things Thee to see."', whoEn: 'George Herbert' },
  { cn: '在我拇指与手指之间，矮胖的笔安卧。我要用它挖掘。', whoCn: '希尼《挖掘》', en: '"Between my finger and my thumb the squat pen rests. I’ll dig with it."', whoEn: 'Seamus Heaney' },
  { cn: '在我们之后存留下来的，将是爱。', whoCn: '拉金《阿伦德尔之墓》', en: '"What will survive of us is love."', whoEn: 'Philip Larkin' },
  { cn: '那个传统从未离开我：天堂将是某种图书馆。', whoCn: '博尔赫斯《天赋之诗》', en: '"Never that tradition left me, that paradise will be a kind of library."', whoEn: 'Jorge Luis Borges' },
  { cn: '在你所说与我所听之间，站着一个谎言；在你所予与我所受之间，站着一个真理。在你与我之间，站着生命。', whoCn: '帕斯《在你与我之间》', en: '"Between what you say and what I hear stands a lie; between what you give and what I receive stands a truth. Between you and me stands life."', whoEn: 'Octavio Paz' },
  { cn: '你可以剪断所有的花，但你无法阻止春天开花。', whoCn: '聂鲁达（传）', en: '"You may cut all the flowers, but you cannot keep spring from flowering."', whoEn: 'Neruda (attr.)' },
  { cn: '在对与错的念头之外，有一片田野。我会在那里遇见你。', whoCn: '鲁米《玛斯纳维》', en: '"Beyond the thought of wrongdoing and rightness, there is a field. I’ll meet you there."', whoEn: 'Rumi' },
  { cn: '你不是大海中的一滴水，你是水滴中的整个大海。', whoCn: '鲁米（传）', en: '"You are not a drop in the ocean. You are the entire ocean in a drop."', whoEn: 'Rumi (attr.)' },
  { cn: '即使从悲伤里，也会有好事发生。', whoCn: '哈菲兹《颂歌》', en: '"Even from sadness, there will come something good."', whoEn: 'Hafez' },
  { cn: '等待你的这些夜，是秋夜漫长，还是露水的须臾？', whoCn: '和泉式部《小仓百人一首》', en: '"Waiting for you — are these nights the long autumn night, or only a moment’s dew?"', whoEn: 'Izumi Shikibu' },
  { cn: '花的颜色已经褪去，我闲坐在世上，久雨不断。', whoCn: '小野小町《小仓百人一首》', en: '"The flowers’ color has faded — idly in this world I have waited, while the long rains fell."', whoEn: 'Ono no Komachi' },
  { cn: '海面渐暗，野鸭的啼声隐隐发白。', whoCn: '松尾芭蕉', en: '"The sea darkens; the wild ducks’ cries are faintly white."', whoEn: 'Basho' },
  { cn: '在那天到来之前，就让我头发凌乱吧。', whoCn: '尹东柱《直到那天》', en: '"Till that day comes, let my hair grow wild."', whoEn: 'Yun Dong-ju' },
  { cn: '在人与星辰之间，在给予与接受之间，有一段不可知的距离。', whoCn: '蕾雅·戈德堡《在人与星之间》', en: '"Between a man and a star, between giving and receiving, there is a distance beyond knowing."', whoEn: 'Lea Goldberg' },
  { cn: '天空是一只钉盒，盒盖在风中缓缓摇晃。', whoCn: '特朗斯特罗默《蓝山雀》', en: '"The sky is a nail-box, its lid swinging slowly in the wind."', whoEn: 'Tomas Tranströmer' },
  { cn: '一场死亡之后，一切静止了一阵。', whoCn: '特朗斯特罗默《一场死亡之后》', en: '"After a death, nothing moves for a while."', whoEn: 'Tomas Tranströmer' },
  { cn: '总有某物试图证明：天空是不可触及的。', whoCn: '扎加耶夫斯基《总有什么》', en: '"Always something tries to prove that one cannot touch the sky."', whoEn: 'Adam Zagajewski' },
  { cn: '我愿意在人们的心里留下痕迹，而不是书页上。', whoCn: '叶夫图申科', en: '"I would like to leave a mark on people’s hearts, not on the pages of books."', whoEn: 'Yevtushenko' },
  { cn: '人啊，亲爱的，所有的苦难，到处、永远，都在我心头与手上。', whoCn: '帕斯捷尔纳克《日瓦戈医生》', en: '"Human beings, my dear, all the suffering, everywhere and always, lies before my heart and hands."', whoEn: 'Boris Pasternak' },
  { cn: '爱是两种孤独相互保护、相互致意。', whoCn: '里尔克', en: '"Love consists in this: that two solitudes protect and greet each other."', whoEn: 'Rilke' },
  { cn: '仿佛整个造化都值得被辩护。', whoCn: '安妮·卡森《玻璃随笔》', en: '"As if the whole of creation deserved to be defended."', whoEn: 'Anne Carson' },
  { cn: '记住，你是大地的皮肤。', whoCn: '乔伊·哈乔《记住》', en: '"Remember the earth whose skin you are."', whoEn: 'Joy Harjo' },
  { cn: '把她的脸盖起来吧；我的眼发花了；她死时还年轻。', whoCn: '韦伯斯特《马尔菲公爵夫人》', en: '"Cover her face; mine eyes dazzle; she died young."', whoEn: 'John Webster' },
  { cn: '我也讨厌诗：但有比这一切玩物更重要的东西。', whoCn: '玛丽安·摩尔《诗》', en: '"I, too, dislike it: there are things that are important beyond all this fiddle."', whoEn: 'Marianne Moore' },
  { cn: '十有九人堪白眼，百无一用是书生。', whoCn: '黄景仁《杂感》', en: '"Nine in ten men deserve my white-eye’s disdain; of a hundred uses, the scholar has none."', whoEn: 'Huang Jingren' },
  { cn: '似此星辰非昨夜，为谁风露立中宵。', whoCn: '黄景仁《绮怀·其十五》', en: '"Stars such as these are not last night’s — for whom do I stand, in wind and dew, till midnight?"', whoEn: 'Huang Jingren' },
  { cn: '千家笑语漏迟迟，忧患潜从物外知。悄立市桥人不识，一星如月看多时。', whoCn: '黄景仁《癸巳除夕偶成》', en: '"A thousand households laugh as the water-clock drips slow; unbidden, my worries learn the world beyond things. I stand silent on the market bridge, unknown to all, long watching one star bright as the moon."', whoEn: 'Huang Jingren' },
  { cn: '全家尽在秋风里，羞愧梁王策榇台。', whoCn: '黄景仁《都门秋思·其二》', en: '"My whole family stands in the autumn wind — I blush before the tomb-platform the Prince of Liang decreed."', whoEn: 'Huang Jingren' },
  { cn: '惨惨柴门风雪夜，此时有子不如无。', whoCn: '黄景仁《别老母》', en: '"Dread at the brush gate on a night of wind and snow — at such a time, having a son is worse than having none."', whoEn: 'Huang Jingren' },
] as const

const phase = atom({ plugin: 'lufei-spinner', key: 'phase' } as const, 0, {
  shape: 'phase-1',
})
const poem = atom({ plugin: 'lufei-spinner', key: 'poem' } as const, 0, {
  shape: 'poem-1',
})

export const register: Register = on => {
  let tick: Timer | null = null
  // 起点每回合随机：重载/重启后也不会每轮从同一首开始；回合内仍顺序轮播。
  let poemBase = 0

  const stop = () => {
    tick?.cancel()
    tick = null
  }

  on('prompt.submit', async ($, e, next) => {
    stop()
    poemBase = Math.floor(Math.random() * POEMS.length)

    let seconds = 0
    const show = () => {
      const step = Math.floor(seconds / STEP_S) % CYCLE
      void update($, phase, () => (step < MOONS.length ? step : CYCLE - step))
      void update($, poem, () => (poemBase + Math.floor(seconds / 5)) % POEMS.length)
    }
    await update($, phase, () => 0)
    show()

    tick = $.clock.every(1000, () => {
      seconds += 1
      show()
    })

    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    stop()

    return next(e)
  })

  on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
    const idx = await read($, phase)

    // 引擎默认后缀是一枚省略号；改写后月相跟着它，时间/token 计数照旧。
    return next({ ...e, props: { ...e.props, suffix: `… ${MOONS[idx]}` } })
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    // 只在回合工作时出现；有调查占带时让路。
    if (!e.props.isWorking || e.props.hasSurvey) {
      return next(e)
    }

    const line = POEMS[await read($, poem)]!
    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        <Text dimColor>
          {line.cn} —— {line.whoCn}
        </Text>
        <Text dimColor>
          {line.en} — {line.whoEn}
        </Text>
      </Box>
    )
  })
}
