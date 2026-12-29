interface Exchange {
  title: [string, string];
  passage: string;
  hour: number;
  minute?: number;
  prepare(): void;
}

const numbers: Record<string, Exchange> = {
  Eden: {
    title: ['Eden · At the cabin', '伊甸 · 林中小屋'],
    passage: 'Cabin Eden Actions',
    hour: 19,
    prepare() {
      V.Equipment.phone.spare = true;
      Object.assign(V, { location: 'cabin', syndromeeden: 1, edenfreedom: 2, edendays: 0, edenCaged: 0, edenCagedEscape: 0 });
      V.loveInterest.primary = 'Eden';
      V.daily.eden.hunting = 0;
      maplebirch.SugarCube.Wikifier.wikifyEval('<<npc Eden>><<person1>>');
    }
  },
  Gwylan: {
    title: ['Gwylan · Forest shop', '格威岚 · 森林商店'],
    passage: 'Gwylan Talk Shop',
    hour: 12,
    prepare() {
      V.Equipment.phone.spare = true;
      V.location = 'forest_shop';
      V.loveInterest.primary = 'Gwylan';
      for (const memory of ['findGwylanIntro', 'forestShopIntro', 'clothesTalkIntro', 'loveInterest']) Memories.Gwylan.add(memory);
    }
  },
  Jordan: {
    title: ['Jordan · At the temple', '约旦 · 神殿'],
    passage: 'Temple Jordan',
    hour: 10,
    prepare() {
      Object.assign(V, { temple_rank: 'initiate', temple_vigil_asked: 1 });
      V.daily.jordan.leftAfterRitualReport = false;
    }
  },
  River: {
    title: ['River · Soup kitchen', '瑞沃 · 施粥所'],
    passage: 'Soup Kitchen',
    hour: 18,
    prepare() {
      V.soup_kitchen_known = 1;
      Memories.River.add('firstSoupKitchenMeeting');
      Memories.River.add('letPcCookInSoupKitchen');
    }
  },
  Sirris: {
    title: ['Sirris · Shop shift', '西里斯 · 店里帮工'],
    passage: 'Adult Shop Approach Sirris',
    hour: 17,
    prepare() {
      Object.assign(V, { adultshopclerk: 1, adultshophelped: 0, adultshopstate: 'sirris' });
    }
  },
  Sam: {
    title: ['Sam · In the park', '萨姆 · 公园'],
    passage: 'Sam Park',
    hour: 6,
    minute: 15,
    prepare() {
      Memories.Sam.add('firstParkMeeting');
      Object.assign(V, { oceanbreezejob: 1, tablesservedstat: 30 });
    }
  },
  Darryl: {
    title: ['Darryl · Behind the bar', '达里尔 · 酒吧工作'],
    passage: 'Strip Club Management',
    hour: 20,
    prepare() {
      Memories.Darryl.add('firstOfficeVisit');
      Object.assign(V, { stripclubintro: 1, stripclubbartendingintro: 1, drinksservedstat: 30, phase: 1, phase2: 0 });
    }
  },
  Briar: {
    title: ['Briar · In the office', '布莱尔 · 办公室'],
    passage: "Briar's Office",
    hour: 20,
    prepare() {
      Object.assign(V, { phase: 0, brotheljob: 1 });
      Object.assign(V.brothelshowdata, { intro: 2, type: 'none' });
      V.brothelshowdata.counts.done = 1;
    }
  }
};
export default numbers;
