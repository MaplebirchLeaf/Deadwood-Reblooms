import Grades from './School/Grades';
import Inspections from './School/Inspections';

export default function School(maplebirch: typeof window.maplebirch): void {
  Grades(maplebirch);
  Inspections(maplebirch);
  // 包装原版校服判断，保留原函数与其他模组继续串联包装的空间。
  maplebirch.tool.onInit(() => {
    const wearingSchoolOutfit = window.wearingSchoolOutfit;
    if (wearingSchoolOutfit)
      window.wearingSchoolOutfit = () => {
        const original = wearingSchoolOutfit();
        return maplebirch.get('LifeSimulation')?.school.dressCode.accepts(original) ?? original;
      };

    // 原版的课程提示由 questmarker 独立生成，免听时只关闭学校提醒。
    for (const event of setup.events ?? []) {
      if (event.name === 'school day') {
        const condition = event.condition;
        event.condition = () => (!maplebirch.get('LifeSimulation') || !V.LifeSimulation.school.attendance_exempt) && condition.call(event);
      }
      if (event.name === 'tomorrow') {
        event.text = `<<if maplebirch.get('LifeSimulation') and $LifeSimulation.school.attendance_exempt>><<lanSwitch 'You may attend school tomorrow.' '明天你可以自愿上课。'>><<else>>${event.text}<</if>>`;
      }
      if (event.name === 'no school') {
        event.text = `<<if maplebirch.get('LifeSimulation') and $LifeSimulation.school.attendance_exempt and Time.schoolDay>><<lanSwitch 'You may attend lessons today.' '今天你可以自愿上课。'>><<else>>${event.text}<</if>>`;
      }
    }
  });

  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-school-locker', passage: 'School Lockers' });

  // 教室先检查外衣是否缺失，再检查校服。让符合现行校规的穿着进入原版上课分支。
  const classroomDress = {
    src: '$worn.upper.type.includes("naked") and $worn.lower.type.includes("naked")',
    applyafter: ' and !wearingSchoolOutfit()',
    expected: 1
  };

  // 更衣提示结束当前页面，不跨过原版课时分支包裹后续内容。
  const classroomChoice = {
    srcmatch: /<<classRoomEarSlime "[^"]+">>(?=\s*<<if \$worn\.upper\.type\.includes\("naked"\))/,
    applyafter: '<<deadwood-reblooms-school-classroom-dress>><<if _deadwood_reblooms_school_dress_rejected>><<exit>><</if>>',
    expected: 1
  };

  // 泳池沿用正常泳课分支，不改变 swimall 所记录的原版全班着装任务。
  const swimmingDress = [
    {
      src: '$exposed gte 2 and $swimall isnot 1',
      applyafter: ' and !maplebirch.get("LifeSimulation").school.dressCode.allowsNudity',
      expected: 1
    },
    {
      src: '$worn.lower.type.includes("swim")))',
      applyafter: ' or (maplebirch.get("LifeSimulation").school.dressCode.allowsNudity and ["upper", "lower", "under_upper", "under_lower"].every(slot => $worn[slot].type.includes("naked")))',
      expected: 1
    }
  ];

  // 普通导航与事件分流使用同一校规许可，不改写原版暴露值。
  const campusNavigationDress = {
    srcmatchgroup: /(?<=<<if !\["early", "late", "earlynoschool", "latenoschool", "daynoschool"\]\.includes\(\$schoolstate\) and )\$exposed gte 1(?=>>)/,
    applyafter: ' and !maplebirch.get("LifeSimulation").school.dressCode.allowsNudity',
    expected: 1
  };

  // 只匹配开场躲藏叙述的首个 lewdness 宏，遇到其他宏即停止，不触及随机事件分支。
  const campusHidingDress = {
    srcmatchgroup: /\$exposed gte 1(?=>>(?:(?!<<)[\s\S])*<<lewdness>>)/,
    applyafter: ' and !maplebirch.get("LifeSimulation").school.dressCode.allowsNudity',
    expected: 1
  };

  // 只为学生保留原版留堂要求，中庭和走廊共用同一条规则。
  const studentDetention = {
    srcmatchgroup: /\$detention gte 1(?= and \$daily\.school\.detentionAttended isnot 1)/g,
    applyafter: ' and $LifeSimulation.school.role is "student"',
    expected: 2
  };

  // 校规允许裸体后，检查仍照常进行，只为原版的脱衣、穿衣句补上实际衣物判断。
  maplebirch.tool.macro.before('destinationpoolchangingroom', function () {
    new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-school-pool-private-link>>');
  });
  maplebirch.tool.inject({
    locationPassage: {
      'Science Classroom': [{ ...classroomDress }, { ...classroomChoice }],
      'Maths Classroom': [{ ...classroomDress }, { ...classroomChoice }],
      'Housekeeping Classroom': [{ ...classroomDress }, { ...classroomChoice }],
      'History Classroom': [{ ...classroomDress }, { ...classroomChoice }],
      'English Classroom': [{ ...classroomDress }, { ...classroomChoice }],
      'School Pool': [
        ...swimmingDress.map(rule => ({ ...rule })),
        {
          src: '<<classRoomEarSlime "swimming">>',
          applyafter: '<<deadwood-reblooms-school-classroom-dress>>',
          expected: 1
        },
        { src: '<<if $poolroomstate is "own">>', applybefore: '<<if _deadwood_reblooms_school_dress_rejected isnot true>>', expected: 1 },
        { srcmatch: /<<\/if>>\s*$/, applyafter: '<</if>>', expected: 1 }
      ],
      'School Swimming Late': swimmingDress.map(rule => ({ ...rule })),
      'Swimming Lesson': [
        // 已获批的校规不再触发旧裸体泳课的礼顿惩罚，不修改原版全班任务记录。
        { src: '$swimnudecounter gte 10 and $swimall isnot 1', applyafter: ' and !maplebirch.get("LifeSimulation").school.dressCode.allowsNudity', expected: 1 },
        // 两个练习入口插在 Focus／Socialise 之后、Daydream 之前，和原版课程选项排在一起。
        { src: '<<daydreamicon>>', applybefore: '<<deadwood-reblooms-swimming-lesson-link>>', expected: 1 }
      ],
      "Bailey's Office": [
        // 贝利只有 7–9 点在办公室，入口仍受原版 _options 限制，避免打断惩罚场景。
        {
          src: '<<baileyRentReclaimOption>>',
          applybefore: '<<deadwood-reblooms-school-attendance-link>>\n',
          expected: 1
        }
      ]
    }
  });

  maplebirch.tool.inject({
    locationPassage: {
      'School Front Courtyard': [
        { ...campusNavigationDress },
        { ...campusHidingDress },
        { ...studentDetention },
        // 仅接管通往 Hallways 的原版一分钟入口，保留中庭其余事件与离校选项。
        {
          srcmatch: /<<entranceicon>><<link \[\[[^\]\n]+\|Hallways]]>><<pass 1>><<\/link>>/,
          to: '<<deadwood-reblooms-school-entry>><<if !_deadwood_reblooms_change_required>>$&<</if>>',
          expected: 1
        }
      ],
      'School Rear Courtyard': [
        {
          srcmatch: /<<entranceicon>><<link \[\[[^\]\n]+\|Hallways]]>><<pass 1>><<\/link>>/,
          applybefore: '<<deadwood-reblooms-school-encounters>>\n\t\t\t',
          expected: 1
        },
        { ...campusNavigationDress },
        { ...campusHidingDress }
      ],
      Hallways: [
        { ...campusNavigationDress },
        { ...campusHidingDress },
        // 校规许可时仍抽取普通走廊事件，不再进入以躲藏为前提的违规暴露事件池。
        {
          srcmatchgroup: /\$exposed gte 1(?=>>\s*<<eventsschoolhallwaysexposed>>)/,
          applyafter: ' and !maplebirch.get("LifeSimulation").school.dressCode.allowsNudity',
          expected: 1
        },
        // 职位免除强制留堂，仍可在原版留堂入口旁主动参加。
        {
          srcmatch: /<<if \$schoolstate is "afternoon"(?=[^\n]*\$pillory\.tenant\.special\.name)/,
          applybefore: '<<deadwood-reblooms-school-voluntary-detention>>',
          expected: 1
        },
        // 原版仍显示留堂和勒索。只解除学生干部进办公室的限制。
        { srcmatch: /\$detention gte 1(?= and \$daily\.school\.detentionAttended isnot 1>>)/, applyafter: studentDetention.applyafter, expected: 1 },
        // 储物柜前的链接数随留堂和特殊事件变化，按原版储物柜定位公告栏。
        {
          srcmatch: /<<lockericon>><<link \[\[[^\]\n]+\|School Lockers]]>/,
          applybefore: '<<deadwood-reblooms-school-hallway-links>>',
          expected: 1
        }
      ],
      Canteen: [
        {
          // 原版午餐选项结束处，避开重逢等独占场景，保留离开前的空行。
          src: '<<if $daily.school.lunchEaten isnot 1',
          applybefore: '<<deadwood-reblooms-school-encounters>>',
          expected: 1
        },
        {
          srcmatchgroup: /\$exposed gte 1(?=>>\s*<<if \$schoolstate is "lunch">>)/,
          applyafter: ' and !maplebirch.get("LifeSimulation").school.dressCode.allowsNudity',
          expected: 1
        },
        // 只开放自己的午餐、普通同学交谈与奶昔，不改罗宾重逢及具名 NPC 剧情。
        {
          srcmatchgroup: /(?<=<<(?:if \$daily\.school\.lunchEaten isnot 1|elseif \$daily\.school\.canteenApproach isnot 1|if def \$milkshake and \$milkshake gt 0) and )\$exposed lte 0(?=>>)/g,
          to: '($exposed lte 0 or maplebirch.get("LifeSimulation").school.dressCode.allowsNudity)',
          expected: 3
        },
        {
          src: '$exposed gte 1 and $schoolstate is "lunch"',
          applyafter: ' and !maplebirch.get("LifeSimulation").school.dressCode.allowsNudity',
          expected: 1
        }
      ],
      'School Library': [
        {
          srcmatchgroup: /\$exposed gte 1(?=>>\s*<<if Time.schoolDay and \$schoolstate isnot "early" and \$schoolstate isnot "late">>)/,
          applyafter: ' and !maplebirch.get("LifeSimulation").school.dressCode.allowsNudity',
          expected: 1
        },
        // 校规许可时开放公共区域，礼顿的特殊事件条件与随机遭遇不变。
        {
          srcmatchgroup: /\$exposed gte 1(?= and Time.schoolDay and \$schoolstate isnot "early" and \$schoolstate isnot "late">>)/,
          applyafter: ' and !maplebirch.get("LifeSimulation").school.dressCode.allowsNudity',
          expected: 1
        },
        {
          // 只改原版柜台的初见与熟人分支，换班链接另有自己的条件。
          srcmatchgroup: /(?<=\$sydneySeen\.includes\(["']library["']\)\) and |<<elseif _sydney_location is ["']library["'] and )\$exposed lte 0(?=>>)/g,
          to: '($exposed lte 0 or maplebirch.get("LifeSimulation").school.dressCode.allowsNudity)',
          expected: 2
        },
        {
          srcmatchgroup: /(?<=<<projectoptions>>\s*<<if )\$exposed gte 1(?=>>)/,
          applyafter: ' and !maplebirch.get("LifeSimulation").school.dressCode.allowsNudity',
          expected: 1
        }
      ],
      'Sydney Walk': [
        // 在原版留堂条件上追加学生身份检查，其余限制照常保留。
        {
          srcmatchgroup: /\$detention gte 1(?= and \$daily\.school\.detentionAttended isnot 1)/g,
          applyafter: ' and $LifeSimulation.school.role is "student"',
          expected: 1
        }
      ]
    },
    widgetPassage: {
      'Widgets School Events': [
        // 中庭的随机事件也须认可已生效校规，避免普通导航放行后又强制躲藏。
        {
          srcmatchgroup: /(?<=<<set _whitney to C\.npc\.Whitney>>\s*<<if )\$exposed gte 1(?=>>)/,
          applyafter: ' and !maplebirch.get("LifeSimulation").school.dressCode.allowsNudity',
          expected: 1
        }
      ],
      'Widgets Events Maths': [
        {
          // 裸身无下装可拉，获准裸露时也不抽取以缺少内裤为由处罚的分支。
          srcmatch: /<<addinlineevent "mathsLowerLiftTease">>[\s\S]*?<<\/addinlineevent>>/,
          to: '<<if !$worn.lower.type.includes("naked") and (!$worn.under_lower.type.includes("naked") or !maplebirch.get("LifeSimulation").school.dressCode.allowsNudity)>>$&<</if>>',
          expected: 1
        }
      ],
      'Widgets School': [
        {
          srcmatchgroup: /(?<=<<widget "schoolperiod">>\s*<<if )\$exposed lte 0(?=>>)/,
          applyafter: ' or maplebirch.get("LifeSimulation").school.dressCode.allowsNudity',
          expected: 1
        }
      ],
      'Widgets Sydney': [
        // 免听只解除针对 PC 的逃课警告。悉尼自己的上课与值班安排照常执行。
        { src: '<<widget "sydneyLibrary">>', applyafter: '<<if $LifeSimulation.school.attendance_exempt>><<unset $daily.sydney.classWarn>><</if>>', expected: 1 },
        {
          src: '($sydneyScience isnot 1 and $schoolstate is "first") or ["fourth", "fifth"].includes($schoolstate)',
          to: '($&) and !$LifeSimulation.school.attendance_exempt',
          expected: 1
        },
        // 在原版留堂条件上追加学生身份检查，其余限制照常保留。
        {
          srcmatchgroup: /\$detention gte 1(?= and \$daily\.school\.detentionAttended isnot 1)/g,
          applyafter: ' and $LifeSimulation.school.role is "student"',
          expected: 3
        }
      ],
      Social: [
        // Social 是原版 widget，紧邻学校声望卡片插入，保持原版的双列排版。
        {
          src: '<<relation-box-simple _studentBoxConfig>>',
          applyafter: '\n\t\t\t<<deadwood-reblooms-school-social>>',
          expected: 1
        }
      ]
    }
  });
}
