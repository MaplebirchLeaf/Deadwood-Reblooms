type Tip = readonly [english: string, chinese: string];

export default function Tips(core: typeof maplebirch): void {
  const add = (category: string, ...tips: Tip[]) => {
    core.tool.patch.tips.add(category, ...tips.map(([en, cn]) => `<<lanSwitch ${JSON.stringify(en)} ${JSON.stringify(cn)}>>`));
  };

  add('general', ['People have their own routines. Try looking for them at a different time of day.', '镇上的人各有安排。换个时间，也许能找到你要见的人。']);

  if (core.get('Finance'))
    add(
      'general',
      ['The financial centre on the High Street offers bank accounts and property services.', '商业街的金融中心可以开户，也可以看房。'],
      ['A debit card spends your bank savings. A credit card leaves a bill to pay.', '借记卡用的是银行存款。信用卡花出去的钱，之后还得还。'],
      ['A home comes with bills. Leave something in the bank for its upkeep.', '房子买下来，账单也跟着来了。银行里最好留些维护费。'],
      ['A spare bed can make room for someone you care about.', '多一张合适的床，也许就能让在意的人住下来。'],
      ['Unpaid wages, overdue bills or accidents can stop production, even when morale is high.', '欠薪、欠费或出了事故，士气再高也可能停工。'],
      ['Company accounts can tell you more than a rising share price.', '公司的账目，有时比上涨的股价更值得看。'],
      ['Avery keeps papers about the tower in the office. The construction site may answer other questions.', '艾弗里的办公室留着塔楼的文件。有些疑问，去工地看看或许能找到答案。'],
      ['High windows offer a view of the town, and a way down for those with suitable wings.', '高处的窗外是小镇。长着合适翅膀的人，也许能从那里滑翔出去。']
    );

  if (core.get('Finance') && core.get('Transport'))
    add(
      'general',
      ['Make plans for the weekend at home. Check your journal for the time.', '周末想一起出门，可以在家约好。别忘了看看日志里的时间。'],
      ['You can give your live-in lover a lift when you drive out.', '开车出门时，也可以捎上同住的恋人。']
    );

  if (core.get('Breakthroughs')) add('general', ['Pushing your limits takes more than practice. Some experiences leave a lasting change.', '想突破极限，光练习还不够。有些经历会留下长久的改变。']);

  if (core.get('LifeSimulation')) {
    add(
      'general',
      ['A good run at the card tables may earn you something useful for the walk home. Ask at the cashier.', '牌桌上手气好，回家时也许能多一份防身的东西。可以问问筹码柜台的人。'],
      ['The school noticeboard is worth checking if you have duties to attend to.', '有校内事务要处理时，可以看看学校公告栏。'],
      ['Leighton handles requests to arrange your own school attendance.', '想自行安排上课，可以找礼顿谈谈。'],
      ['A history project can begin with a painting in the museum.', '博物馆里的一幅画，也许能成为历史课题的开头。'],
      ['The gym on Cliff Street has indoor equipment for rainy days.', '雨天也可以训练。峭壁街的健身房还有室内器械。'],
      ['The gym offers a training plan to gradually increase your body size.', '健身房有让体型逐步增长的训练计划。'],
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
      ['Dread and fascination can distract you. Take a quiet moment in your bedroom or at the temple.', '恐惧与入迷都会让你分神。回卧室或去神殿定定神。'],
      ['Sleep and prayer can help restore your sanity.', '睡上一觉或做些祈祷，能帮你恢复理智。']
    );

  if (core.get('StreetLife'))
    add(
      'general',
      ['Ask Landry at the Harvest Street pub if you need some extra money.', '想挣点外快，可以问问丰收街酒馆的兰德里。'],
      ['Once the goods are delivered, collect your pay at the pub.', '货送到了，别忘了回酒馆领钱。']
    );

  if (core.get('Romance')?.robin)
    add(
      'general',
      ['Robin may have ideas for the stall. Try talking in Robin’s room after a day at the beach or park.', '摆摊回来后，可以去罗宾的房间聊聊。罗宾也许想到了改进的办法。'],
      ['Robin keeps money aside for rent and the shop. The ledger shows what is left to spend.', '罗宾会为房租和店铺留钱。账本上能看出还有多少可以动用。'],
      ['Opening a shop takes paperwork as well as money.', '开店需要资金，也需要跑手续。'],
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
        'Joining the temple does not make Robin available all day. A note or a temple attendant may tell you where to look.',
        '加入神殿后，罗宾也不会全天都有空。门口的字条或值班侍从可以告诉你去哪里找人。'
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
      ['The temple will not authorise a second promise while the first still stands.', '已有共同誓约时，神殿不会再为你主持第二份承诺仪式。'],
      [
        'Your examination date keeps approaching even when Robin is absent. <span class="gold">Check the journal before it is due.</span>',
        '罗宾暂时不在，也不会推迟共同检查的日期。<span class="gold">记得查看日志里的检查安排。</span>'
      ],
      ['Agreeing to investigate a ritual is not the same as agreeing to take part. Robin and Sydney may need time to reconsider.', '答应调查仪式，不等于答应参加仪式。罗宾和悉尼可能需要时间重新考虑。']
    );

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
      ['Temple members can ask Jordan about the choir in the hall. You do not need to bring Robin to join.', '神殿成员可以在大厅向约旦询问唱诗班。加入时不需要带上罗宾。'],
      ['Choir practice runs from 9:00 to 18:00, once a day, except during Sunday mass.', '唱诗练习在 9:00 至 18:00 开放，每天一次。周日弥撒期间暂停练习。'],
      [
        'Report for choir duty between 11:00 and 13:00 on Sunday. Attending ordinary mass first uses the same daily opportunity.',
        '周日 11:00 至 13:00 可以参加唱诗。先参加普通弥撒，也会占用当天的机会。'
      ],
      [
        '<span class="red">Starting choir duty uses your mass opportunity for the day.</span> Finish all three parts to earn its allowance bonus.',
        '<span class="red">开始唱诗就会占用当天的弥撒机会。</span>唱完三部分，才能登记本次津贴加款。'
      ],
      ['Fatigue and alcohol make singing harder. Recent practice helps you keep up with the choir.', '疲劳和醉酒会影响歌唱表现。近期练习有助于跟上唱诗班。'],
      ['Following the choir is easier than singing harmony or leading. Choose a part that suits your current singing level.', '跟唱比和声与领唱更容易。可以按当前歌唱等级选择适合自己的部分。'],
      ['Leading the choir requires practice, completed services and a good performance as well as singing skill.', '取得领唱许可不只看歌唱等级，也需要练习出勤、完整参加唱诗和较好的表现。'],
      [
        'Choir earnings are recorded in your journal. <span class="gold">Collect them with your monthly temple allowance after the examination.</span>',
        '唱诗收入会记在日志里。<span class="gold">月度检查后，随神殿津贴一并领取。</span>'
      ],
      [
        'If the temple withholds your allowance, earlier choir earnings remain on the ledger until you are allowed to collect them.',
        '神殿暂时扣发津贴时，已经登记的唱诗收入仍会保留，等获准领取时再结算。'
      ]
    );

  if (core.get('Countryside')?.orchard)
    add(
      'general',
      ['Rain waters the orchard. Dry weather leaves more work for you or your hired help.', '下雨能替果园浇水。天气干燥时，就得由你或雇工多照看。'],
      ['Fruit set aside for an order may be worth more than a quick sale.', '有订单等着交货时，留下一些水果也许比急着卖掉更划算。']
    );

  if (core.get('Transport'))
    add(
      'general',
      ['Vehicles stay where you park them. A garage can collect one for a fee.', '载具会留在停放的位置。修车厂可以收费替你取车。'],
      ['A mountain bicycle can follow forest trails that are too narrow for a car.', '山地自行车能沿林间小径前进，汽车只能留在街边。'],
      ['Familiarity with the roads shortens your journeys. Rain and snow still slow you down.', '驾驶熟练后，路上花的时间会变短。雨雪天仍要慢行。']
    );

  if (core.get('BirdTower')) add('general', ['Hawk chicks grow quickly. There may be something new to see when you return to the nest.', '小鹰长得很快。下次回巢，也许就能看到新的变化。']);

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
    add('general', ['Keep feeding the ravens fruit. They may bring you a letter.', '多喂几天水果，渡鸦也许会衔来一封信。']);
  }
  if (core.get('NPCTransformations')) add('general', ['Changes in Sydney take time. Purity and vows matter too.', '悉尼身上的变化不会立刻显现。纯洁与誓言同样重要。']);
  if (core.get('CelestialAnomalies')) add('weather', ['The sky sometimes changes in unexpected ways. It may be worth watching.', '天空有时会出现意料之外的变化。可以抬头看看。']);
}
