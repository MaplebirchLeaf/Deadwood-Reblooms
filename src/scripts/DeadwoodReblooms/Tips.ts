type Tip = readonly [english: string, chinese: string];

export default function Tips(core: typeof maplebirch): void {
  const add = (category: string, ...tips: Tip[]) => {
    core.tool.patch.tips.add(category, ...tips.map(([en, cn]) => `<<lanSwitch ${JSON.stringify(en)} ${JSON.stringify(cn)}>>`));
  };

  add('general', ['Check the mod journal if you forget where a job starts or when someone is expecting you.', '想不起委托从哪里开始，或忘了赴约时间，可以看看模组日志。']);

  if (core.get('Finance'))
    add(
      'general',
      ['The financial centre on the High Street offers bank accounts and property services.', '商业街的金融中心可以开户，也可以看房。'],
      ['A debit card spends your bank savings. A credit card leaves a bill to pay.', '借记卡用的是银行存款。信用卡花出去的钱，之后还得还。'],
      ['A home comes with bills. Leave something in the bank for its upkeep.', '房子买下来，账单也跟着来了。银行里最好留些维护费。'],
      [
        'Get a suitable double bed before asking a lover to move in. After moving in, they still go out to work and keep their appointments.',
        '邀请恋人同住前先准备合适的双人床。搬来之后，对方照样会出门上班或赴约。'
      ],
      ['Unpaid wages, overdue bills or accidents can stop production, even when morale is high.', '欠薪、欠费或出了事故，士气再高也可能停工。'],
      [
        'Factory receipts and money raised from shareholders go into separate accounts. Check what the board actually has available to distribute.',
        '工厂回款和股东认购款分开记。想知道董事会有多少利润可分，得看经营账。'
      ],
      ['Avery keeps papers about the tower in the office. The construction site may answer other questions.', '艾弗里的办公室留着塔楼的文件。有些疑问，去工地看看或许能找到答案。'],
      ['High windows offer a view of the town, and a way down for those with suitable wings.', '高处的窗外是小镇。长着合适翅膀的人，也许能从那里滑翔出去。']
    );

  if (core.get('Finance') && core.get('Transport'))
    add(
      'general',
      ['Make plans for the weekend at home. Check your journal for the time.', '周末想一起出门，可以在家约好。别忘了看看日志里的时间。'],
      ['You can give your live-in lover a lift when you drive out.', '开车出门时，也可以捎上同住的恋人。']
    );

  if (core.get('Breakthroughs'))
    add('general', [
      'Hit the original cap first. Mod Statistics lists the feats and other conditions for each attribute breakthrough.',
      '属性先练到原版上限。模组统计里的「属性突破」列出了对应成就和其他条件。'
    ]);

  if (core.get('LifeSimulation')) {
    add(
      'general',
      ['A good run at the card tables may earn you something useful for the walk home. Ask at the cashier.', '牌桌上手气好，回家时也许能多一份防身的东西。可以问问筹码柜台的人。'],
      ['The school noticeboard is worth checking if you have duties to attend to.', '有校内事务要处理时，可以看看学校公告栏。'],
      ['Leighton handles requests to arrange your own school attendance.', '想自行安排上课，可以找礼顿谈谈。'],
      ['A history project can begin with a painting in the museum.', '博物馆里的一幅画，也许能成为历史课题的开头。'],
      [
        'Too wet to train outside? Try the indoor equipment at the Cliff Street gym. Leave enough time before closing to finish your set.',
        '下雨时可以用峭壁街健身房的室内器械。开练前看看时间，得赶在闭馆前做完一组。'
      ],
      ['Tablets from the hospital pharmacy can be taken from your medicine drawer.', '医院药房买来的药片，可以从药柜中取出服用。'],
      ['<span class="purple">Taking tablets too often can leave you dependent on them.</span>', '<span class="purple">药吃得太勤，也许会越来越离不开它。</span>'],
      ['Wakefulness tablets postpone some fatigue. <span class="red">It catches up when they wear off.</span>', '提神药能暂时压下疲劳。<span class="red">药效过后，疲劳还是会找上来。</span>']
    );
    add('tentacles', ['A whip or baton borrowed from the temple can help against tentacles. Keep a hand free to use it.', '神殿借来的鞭子或短棍，可以用来对付触手。记得留出一只空闲的手。']);
  }

  if (core.get('Resolve'))
    add(
      'general',
      ['A clear head makes studying easier. Some strange encounters can unsettle your mind.', '头脑清醒时，学习也更轻松。有些怪事却会动摇你的理智。'],
      ['Take a quiet moment in your bedroom or pray at the temple if dread or fascination is making it hard to focus.', '恐惧或入迷让你难以集中时，可以回卧室定神，或去神殿祈祷。'],
      [
        'Meals and drinks at the Ocean Breeze help in different amounts. The café tells you how much hunger or thirst a serving restores.',
        '海风咖啡馆的餐点和饮料效果各不相同。吃喝后会显示这份东西补了多少饱腹或饮水。'
      ]
    );

  if (core.get('StreetLife'))
    add(
      'general',
      ['Ask Landry at the Harvest Street pub if you need some extra money.', '想挣点外快，可以问问丰收街酒馆的兰德里。'],
      ['Once Landry’s goods are delivered, collect your pay at the pub.', '兰德里的货送到了，别忘了回酒馆领钱。'],
      [
        'After taking a police bounty, check the last sighting and the time left on the lead. Return to the station to collect the reward.',
        '接下悬赏后，先看最后的目击地点和线索剩余时限。处理完案件要回警局领赏。'
      ]
    );

  if (core.get('Romance')?.robin)
    add(
      'general',
      ['Robin may have ideas for the stall. Try talking in Robin’s room after a day at the beach or park.', '摆摊回来后，可以去罗宾的房间聊聊。罗宾也许想到了改进的办法。'],
      ['Robin keeps money aside for rent and the shop. The ledger shows what is left to spend.', '罗宾会为房租和店铺留钱。账本上能看出还有多少可以动用。'],
      ['Once both stalls are upgraded, ask Robin about opening a shop. The first application goes through the town hall.', '两处摊位都改造完后，可以和罗宾商量开店。第一份申请要去市政厅办。'],
      ['A substitute can keep Robin’s shop open while Robin is elsewhere.', '罗宾有别的安排时，可以请人照看店铺。'],
      ['After joining the temple, you can talk about it in Robin’s room when Robin is free.', '加入神殿后，可以趁罗宾有空时，在房间里聊聊神殿。'],
      [
        'Robin’s trial needs an appointment with Jordan. Check your journal for the date before returning to the temple quarters.',
        '罗宾的试炼需要先向约旦预约。前往神殿宿舍前，可以在日志里确认日期。'
      ],
      [
        'Before Robin’s trial, an evening visit to the temple can help with preparation. School, tutoring and work may leave less time for it.',
        '罗宾参加试炼前，傍晚可以陪同去神殿准备。上学、家教和工作可能会占用这段时间。'
      ],
      ['Failing the trial does not end Robin’s route. Give Robin time before discussing another attempt.', '试炼失败不会结束罗宾的路线。先给罗宾一些时间，再谈是否重新尝试。'],
      [
        'On school-free days, Robin may be at the temple or the drinks shop. Look for a note on the bedroom door before heading out.',
        '不上学的时候，罗宾可能在神殿，也可能在饮品店。出门找人前，先看看罗宾房门上的纸条。'
      ],
      [
        'Your grace and Robin’s temple contribution are separate. Praying for yourself does not complete Robin’s shared duties.',
        '你的恩典与罗宾的神殿贡献分别记录。为自己祈祷，不能代替和罗宾一起完成工作。'
      ],
      [
        'Robin’s faith and doubt can change through your time together. Listen when Robin has something to say about the temple.',
        '共同相处会影响罗宾的信仰与动摇。罗宾想谈神殿时，不妨听听对方的想法。'
      ],
      [
        'Jordan considers your contributions, shared work and Robin’s faith before approving a promise. Love alone is not enough.',
        '批准承诺仪式前，约旦会考虑你们的贡献、共同完成的工作和罗宾的信仰。仅有爱意还不够。'
      ],
      [
        'Your examination date keeps approaching even when Robin is absent. <span class="gold">Check the journal before it is due.</span>',
        '罗宾暂时不在，也不会推迟共同检查的日期。<span class="gold">记得查看日志里的检查安排。</span>'
      ]
    );

  if (core.get('Romance') && core.get('Equipment'))
    add('general', ['Once you have Robin’s number, text to ask where they are before crossing town.', '交换号码后，出门找罗宾之前可以先发条短信问问去向。']);

  if (core.get('Romance')?.sydney)
    add(
      'general',
      ['Sydney may have time to discuss your science project over lunch.', '吃午饭时，也许能和悉尼聊聊科学课题。'],
      ['Sydney still has duties at the temple, even when you share a home.', '即使住在一起，悉尼也还有神殿的工作要做。']
    );

  if (core.get('Romance')?.kylar) add('general', ['Kylar may watch your other housemates closely.', '凯拉尔可能会格外留意你的其他同住者。']);
  if (core.get('Romance')?.whitney) add('general', ['Whitney sometimes lingers near the docks. A quiet moment may be a chance to talk.', '惠特尼有时会在码头逗留。周围安静下来，也许是说话的机会。']);

  if (core.get('Temple'))
    add(
      'general',
      [
        'Temple members can ask Jordan about joining the choir. Daily practice runs from 09:00 to 18:00 and pauses for Sunday mass.',
        '入教后可以找约旦问唱诗班。练习时间为 09:00 至 18:00，每天一次，周日弥撒时暂停。'
      ],
      [
        'Report for choir duty between 11:00 and 13:00 on Sunday. Attending ordinary mass first uses the same daily opportunity.',
        '周日 11:00 至 13:00 可以参加唱诗。先参加普通弥撒，也会占用当天的机会。'
      ],
      ['Fatigue and alcohol make singing harder. Recent practice helps you keep up with the choir.', '疲劳和醉酒会影响歌唱表现。近期练习有助于跟上唱诗班。'],
      ['Finish all three parts of Sunday choir duty to earn the bonus. It is paid with your monthly temple allowance.', '周日唱完三部分才有额外津贴，月度检查后会随神殿津贴一起发放。'],
      [
        'Check the cloister for field assignments. The records in the scriptorium can help you make sense of what you bring back.',
        '去回廊查看外出委托。带回线索后，抄写室的旧资料有时能帮你认出它们。'
      ],
      [
        'After reporting on the lime kiln, ask Jordan about ordination when the Spear of Virgo is back at the temple and your Grace is at least 100.',
        '报告石灰窑的调查结果后，若维戈之矛已归还、恩典达到 100，可以请约旦举荐你担任司祭。'
      ]
    );

  if (core.get('Countryside')?.orchard)
    add(
      'general',
      ['Berry beds and fruit trees have different planting seasons. Check the planting spot before spending money on seeds.', '浆果和果树的播种季节不同。买种子前可以先到种植处看看。'],
      ['Look for blueberries by the waterfall at the forest lake. Take them out of the fruit crate before using them in a recipe.', '森林湖的瀑布边能找到蓝莓。放进果箱的蓝莓要先取出，才能拿来做饭。'],
      ['If you find a common mushroom in the forest, ask Alex about growing it when Alex is in the farm office.', '在林中采到普通蘑菇后，趁艾利克斯在办公室问问怎么养。'],
      ['Fruit reserved for an order is still in the crate. Check what is free to use before selling or cooking.', '预留给订单的水果还在果箱里。卖货或做饭前，可以先看还有多少没被预留。']
    );

  if (core.get('Transport'))
    add(
      'general',
      ['Open a vehicle’s listing at the dealership to compare passenger seats, upkeep and what roads it can use.', '在车行点开车名，可以比较载客人数、保养费和能走的路。'],
      ['Vehicles stay where you park them. A garage can collect one for a fee.', '载具会留在停放的位置。修车厂可以收费替你取车。'],
      ['A mountain bicycle can follow forest trails that are too narrow for a car.', '山地自行车能沿林间小径前进，汽车只能留在街边。'],
      ['Familiarity with the roads shortens your journeys. Rain and snow still slow you down.', '驾驶熟练后，路上花的时间会变短。雨雪天仍要慢行。']
    );

  if (core.get('Transport') && core.get('Equipment'))
    add('general', ['Open your phone at a spot where a taxi can stop to check the fare before you book.', '在出租车能停靠的地方打开手机，可以先看车费再叫车。']);

  if (core.get('BirdTower')) add('general', ['Once the hawk you adopted is old enough to fly, try inviting it on a hunt from the tower.', '收养的小鹰到了能飞的年纪，可以在鹰塔邀请它一起狩猎。']);

  if (core.get('MoreLoveInterestsAndNPCAvatars'))
    add(
      'general',
      ['<span class="lewd">Awareness</span> affects how many lovers you can keep.', '<span class="lewd">意识</span>会影响你能保留几位恋人。'],
      ['The order of your lovers matters. Some encounters recognise those at the front of the list.', '恋人名单的顺序也有影响。有些场合会先认出排在前面的人。']
    );

  if (core.get('MoreTransformations')) {
    add(
      'animalTFs',
      ['Some jewellery can help you keep an animal form.', '有些饰品能帮助你维持动物形态。'],
      ['Once your whale transformation begins, swimming and diving can further it even after you master swimming.', '鲸化开始后，即使游泳技巧已经练满，游泳和潜水仍能促进成长。']
    );
    add('general', ['Bring fruit to the same flock of ravens on different days. If they leave you a letter, show it to Gwylan.', '分几天带水果去喂同一群渡鸦。它们若给你留了信，可以拿给格威岚看看。']);
  }
  if (core.get('NPCTransformations')) add('general', ['Changes in Sydney take time. Purity and vows matter too.', '悉尼身上的变化不会立刻显现。纯洁与誓言同样重要。']);
  if (core.get('CelestialAnomalies')) add('weather', ['The sky sometimes changes in unexpected ways. It may be worth watching.', '天空有时会出现意料之外的变化。可以抬头看看。']);
}
