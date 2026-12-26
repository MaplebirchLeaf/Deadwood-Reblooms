export default function Payments(maplebirch: typeof window.maplebirch): void {
  const rent = (expected: number) => ({
    srcmatchgroup: /<<if \$money gte \$bailey\.rent\.amount \+ \(\$bailey\.rent\.extraForChildren or 0\)>>/g,
    to: '<<if $money + ($Finance.bank.bailey_knows_account ? $Finance.bank.balance : 0) gte $bailey.rent.amount + ($bailey.rent.extraForChildren or 0)>>',
    expected
  });
  maplebirch.tool.macro.before('rentpay', function () {
    if (this.args[0] === 'robin') return;
    const { amount, extraForChildren } = V.bailey.rent;
    maplebirch.get('Finance')!.prepareBaileyRent(amount + (extraForChildren || 0));
  });
  maplebirch.tool.inject({
    locationPassage: {
      'Rent Seduce': [rent(1)],
      'Temple Prayer': [rent(2)],
      'Tailor Shop': [
        {
          src: '$money gte $tailor_cost',
          to: 'maplebirch.get("Finance").payment.canPay($tailor_cost, "tailor")',
          expected: 1
        },

        {
          src: '$money lt $tailor_cost',
          to: '!maplebirch.get("Finance").payment.canPay($tailor_cost, "tailor")',
          expected: 1
        }
      ],
      Spa: [
        {
          srcmatchgroup: /<<if \$money gte _price>>/g,
          to: '<<if maplebirch.get("Finance").payment.canPay(_price, "spa")>>'
        }
      ],
      'Shopping Centre': [
        {
          srcmatchgroup: /\$money gte (5000|10000|1000|200000)\b/g,
          to: 'maplebirch.get("Finance").payment.canPay($1, "shopping")',
          expected: 4
        }
      ],
      'Pet Shop': [
        {
          srcmatchgroup: /\$money gte (2000|20000|50000|100000|150000|500000|750000|1500000)\b/g,
          to: 'maplebirch.get("Finance").payment.canPay($1, "petShop")',
          expected: 10
        }
      ],
      'Pet Shop Treats': [
        {
          srcmatchgroup: /\$money gte (100|1000|5000|10000|20000|50000|100000)\b/g,
          to: 'maplebirch.get("Finance").payment.canPay($1, "petShop")',
          expected: 7
        }
      ],
      'Hospital Paternity Test': [
        {
          src: '<<if $money gte _cost>>',
          to: '<<if maplebirch.get("Finance").payment.canPay(_cost, "hospitalPaternityTest")>>',
          expected: 1
        }
      ],
      'Hospital Breast Enlargement 2': [
        {
          src: '<<if $money gte (($phase - $player.breastsize) * 500000)>>',
          to: '<<if maplebirch.get("Finance").payment.canPay(($phase - $player.breastsize) * 500000, "hospitalBreastEnlargement")>>',
          expected: 1
        }
      ],
      'Hospital Breast Reduction 2': [
        {
          src: '<<if $money gte (($player.breastsize - $phase) * 200000)>>',
          to: '<<if maplebirch.get("Finance").payment.canPay(($player.breastsize - $phase) * 200000, "hospitalBreastReduction")>>',
          expected: 1
        }
      ],
      'Hospital Penis Enlargement 2': [
        {
          src: '<<if $money gte (($phase - ($player.penissize - 2)) * 500000)>>',
          to: '<<if maplebirch.get("Finance").payment.canPay(($phase - ($player.penissize - 2)) * 500000, "hospitalPenisEnlargement")>>',
          expected: 1
        }
      ],
      'Hospital Penis Reduction 2': [
        {
          src: '<<if $money gte ((($player.penissize - 2) - $phase) * 200000)>>',
          to: '<<if maplebirch.get("Finance").payment.canPay((($player.penissize - 2) - $phase) * 200000, "hospitalPenisReduction")>>',
          expected: 1
        }
      ],
      'Hospital Parasite': [
        {
          src: '<<if $money gte 25000>>',
          to: '<<if maplebirch.get("Finance").medical.canAfford(maplebirch.get("Finance").medical.fee)>>',
          expected: 1
        }
      ],
      'Hospital Tattoo Removal': [
        {
          src: '<<if $money gte 200000>>',
          to: '<<if maplebirch.get("Finance").payment.canPay(200000, "hospitalTattooRemoval")>>',
          expected: 1
        }
      ],
      'Pharmacy Sale': [
        {
          src: '<<if $money gte $pharmacyItem.price>>',
          to: '<<if maplebirch.get("Finance").payment.canPay($pharmacyItem.price, "pharmacy")>>',
          expected: 1
        }
      ],
      'Pharmacy Seduction': [
        {
          src: '<<if $money gte $pharmacyItem.price>>',
          to: '<<if maplebirch.get("Finance").payment.canPay($pharmacyItem.price, "pharmacy")>>',
          expected: 1
        }
      ],
      'Pharmacy Encounter Sex Finish': [
        {
          srcmatchgroup: /\$money gte \$pharmacyItem\.price/g,
          to: 'maplebirch.get("Finance").payment.canPay($pharmacyItem.price, "pharmacy")',
          expected: 3
        }
      ],
      'Pharmacy Ask Custom Lenses': [
        {
          srcmatchgroup: /\$money gte (50000|95000)\b/g,
          to: 'maplebirch.get("Finance").payment.canPay($1, "pharmacyContacts")',
          expected: 3
        }
      ],
      'Pharmacy Lenses': [
        {
          src: '<<if $money gte 20000>>',
          to: '<<if maplebirch.get("Finance").payment.canPay(20000, "pharmacyContacts")>>',
          expected: 1
        }
      ],
      'Pharmacy Morning After pill': [
        {
          srcmatchgroup: /\$money gte 50000\b/g,
          to: 'maplebirch.get("Finance").payment.canPay(50000, "pharmacyAfterPill")',
          expected: 2
        }
      ],
      'Pharmacy Buy Condoms in Bulk': [
        {
          src: '<<elseif $money lt 60000>>',
          to: '<<elseif !maplebirch.get("Finance").payment.canPay(60000, "pharmacyCondoms")>>',
          expected: 1
        },

        {
          srcmatchgroup: /\$money gte (25 \* 6000|50 \* 6000)/g,
          to: 'maplebirch.get("Finance").payment.canPay($1, "pharmacyCondoms")',
          expected: 2
        },

        {
          srcmatchgroup: /\$money gte _price/g,
          to: 'maplebirch.get("Finance").payment.canPay(_price, "pharmacyCondoms")',
          expected: 3
        }
      ],
      'Ocean Breeze': [
        {
          srcmatchgroup: /\$money gte (200|300|500|600|700|1000|5000)\b/g,
          to: 'maplebirch.get("Finance").payment.canPay($1, "cafe")'
        }
      ],
      'Gwylan Ocean Breeze Watch': [
        {
          srcmatchgroup: /\$money gte (200|500|600|700|1000|5000)\b/g,
          to: 'maplebirch.get("Finance").payment.canPay($1, "cafe")',
          expected: 6
        },
        {
          src: '$money gte _foodCost * 100',
          to: 'maplebirch.get("Finance").payment.canPay(_foodCost * 100, "cafe")',
          expected: 1
        }
      ],
      Arcade: [
        {
          srcmatchgroup: /\$money gte 500\b/g,
          to: 'maplebirch.get("Finance").payment.canPay(500, "arcade")',
          expected: 2
        }
      ],

      'Arcade Play': [{ src: '$money gte 500', to: 'maplebirch.get("Finance").payment.canPay(500, "arcade")', expected: 1 }],
      'Arcade Keep Playing': [{ src: '$money gte 500', to: 'maplebirch.get("Finance").payment.canPay(500, "arcade")', expected: 1 }],
      'Arcade Shove': [{ src: '$money gte 500', to: 'maplebirch.get("Finance").payment.canPay(500, "arcade")', expected: 1 }],
      'Arcade Watched Play': [{ src: '$money gte 500', to: 'maplebirch.get("Finance").payment.canPay(500, "arcade")', expected: 1 }],
      'Arcade Watched Stop': [{ src: '$money gte 500', to: 'maplebirch.get("Finance").payment.canPay(500, "arcade")', expected: 1 }],
      'Dance Studio': [
        {
          srcmatchgroup: /\$money gte (1200|2200)\b/g,
          to: 'maplebirch.get("Finance").payment.canPay($1, "danceStudioLessons")',
          expected: 3
        }
      ],
      'Pub Drink': [
        {
          srcmatchgroup: /\$money gte 500\b/g,
          to: 'maplebirch.get("Finance").payment.canPay(500, "pub")',
          expected: 12
        }
      ],
      'Pub Flirt': [
        {
          srcmatchgroup: /\$money gte 500\b/g,
          to: 'maplebirch.get("Finance").payment.canPay(500, "pub")',
          expected: 4
        }
      ],
      'Pub Music': [
        {
          srcmatchgroup: /\$money gte (100|500|3000)\b/g,
          to: 'maplebirch.get("Finance").payment.canPay($1, "pub")',
          expected: 3
        }
      ],
      Pub: [
        {
          srcmatchgroup: /\$money gte (1000|2000)\b/g,
          to: 'maplebirch.get("Finance").payment.canPay($1, "pubAlcohol")',
          expected: 2
        }
      ],
      'Riding School': [
        {
          src: '<<if $money gte 2500>>',
          to: '<<if maplebirch.get("Finance").payment.canPay(2500, "ridingLessons")>>',
          expected: 1
        }
      ],
      'Tattoo Parlour': [
        {
          src: '<<if $money lt 50000>>',
          to: '<<if !maplebirch.get("Finance").payment.canPay(50000, "tattoo")>>',
          expected: 1
        }
      ],
      'Adult Shop Buy Lube in Bulk': [
        {
          src: '<<elseif $money lt 20000>>',
          to: '<<elseif !maplebirch.get("Finance").payment.canPay(20000, "lube")>>',
          expected: 1
        },
        {
          srcmatchgroup: /\$money gte _price/g,
          to: 'maplebirch.get("Finance").payment.canPay(_price, "lube")',
          expected: 5
        }
      ]
    },
    widgetPassage: {
      'Gwylan Widgets': [
        {
          srcmatchgroup: /\$money gte (200|300|500|600|700|1000|5000)\b/g,
          to: 'maplebirch.get("Finance").payment.canPay($1, "cafe")'
        }
      ],
      'Widgets Arcade': [
        {
          src: '$money gte 500',
          to: 'maplebirch.get("Finance").payment.canPay(500, "arcade")',
          expected: 1
        }
      ],
      'Bait Shop Widgets': [
        {
          src: '<<if $money gte 600>>',
          to: '<<if maplebirch.get("Finance").payment.canPay(600, "fishing")>>',
          expected: 1
        },
        {
          src: '$tryOn.value lte $money',
          to: 'maplebirch.get("Finance").payment.canPay($tryOn.value, "clothes")',
          expected: 1
        }
      ],
      'Toy Shop Widgets': [
        {
          src: '$selectedToy.cost lte $money',
          to: 'maplebirch.get("Finance").payment.canPay($selectedToy.cost, "toyShop")',
          expected: 1
        }
      ],

      'Widgets Rent': [rent(4)],
      'Farm Widgets': [rent(1)],
      'Widgets Temple': [rent(1)],
      'Widgets Actions Speak': [rent(1)],
      'Widgets Effects Man': [rent(1)],

      'Widgets Shop': [
        {
          src: '<<if $money gte _totalCost>>',
          to: '<<if maplebirch.get("Finance").payment.canPay(_totalCost, "supermarket")>>',
          expected: 1
        }
      ],
      'Clothing Shop v2 Widgets': [
        {
          src: '<<elseif $money >= getClothingCost(_temp_choice,$shopItemSlot)>>',
          to: '<<elseif maplebirch.get("Finance").payment.canPay(getClothingCost(_temp_choice,$shopItemSlot), "clothes")>>',
          expected: 1
        },

        {
          src: '<<set _canAfford = ($money >= _clothingCost * $buyMultiple and _spaceLeft >= $buyMultiple) ? "" : "disabled">>',
          to: '<<set _canAfford = (maplebirch.get("Finance").payment.canPay(_clothingCost * $buyMultiple, "clothes") and _spaceLeft >= $buyMultiple) ? "" : "disabled">>',
          expected: 1
        },

        {
          src: '<<if $money >= _clothingCost * $buyMultiple and _spaceLeft >= $buyMultiple>>',
          to: '<<if maplebirch.get("Finance").payment.canPay(_clothingCost * $buyMultiple, "clothes") and _spaceLeft >= $buyMultiple>>',
          expected: 1
        },

        {
          src: "$('#buy-send-home > .buy-button > .buy-button-inner').toggleClass('disabled', $money < cost * $buyMultiple || _spaceLeft < $buyMultiple);",
          to: "$('#buy-send-home > .buy-button > .buy-button-inner').toggleClass('disabled', !maplebirch.get(\"Finance\").payment.canPay(cost * $buyMultiple, 'clothes') || _spaceLeft < $buyMultiple);",
          expected: 1
        },

        {
          src: 'if (!item.shop.includes($shopName) or $money lt getClothingCost(item, "under_lower")) return false;',
          to: 'if (!item.shop.includes($shopName) or !maplebirch.get("Finance").payment.canPay(getClothingCost(item, "under_lower"), "clothes")) return false;',
          expected: 1
        }
      ],
      'Widgets Clothing': [
        {
          src: '<<elseif $money gte $_cost>>',
          to: '<<elseif maplebirch.get("Finance").payment.canPay($_cost, "clothes")>>',
          expected: 1
        }
      ],
      'Cosmetics Store Widgets': [
        {
          src: '<<if $money gte _price or Time.dayState is "night">>',
          to: '<<if maplebirch.get("Finance").payment.canPay(_price, "cosmetics") or Time.dayState is "night">>',
          expected: 1
        }
      ],
      'Widgets Furniture': [
        {
          srcmatchgroup: /\$money gte \$_cost/g,
          to: 'maplebirch.get("Finance").payment.canPay($_cost, "furniture")',
          expected: 2
        },

        {
          src: '<<if $money gte $_customCost>>',
          to: '<<if maplebirch.get("Finance").payment.canPay($_customCost, "furniture")>>',
          expected: 1
        }
      ],
      'Hairdressers Widgets': [
        {
          srcmatchgroup: /\$money gte (_currentCost \+ (?:\d+|_dyeCost))/g,
          to: 'maplebirch.get("Finance").payment.canPay($1, "hairdressers")',
          expected: 7
        },

        {
          srcmatchgroup: /\$money gte _currentCost(?! \+)/g,
          to: 'maplebirch.get("Finance").payment.canPay(_currentCost, "hairdressers")',
          expected: 1
        },

        {
          src: '$money gte _currentCost + ($_sydney.hairColour isnot "strawberryblond" ? 3000 : 6000)',
          to: 'maplebirch.get("Finance").payment.canPay(_currentCost + ($_sydney.hairColour isnot "strawberryblond" ? 3000 : 6000), "hairdressers")',
          expected: 1
        },

        {
          srcmatchgroup: /\$money lt _currentCost/g,
          to: '!maplebirch.get("Finance").payment.canPay(_currentCost, "hairdressers")',
          expected: 2
        }
      ]
    }
  });
}
