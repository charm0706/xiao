/**
 * ------------------------------------------------------------
 *  「宇宙星云里的回忆」· 唯一需要编辑的配置文件
 * ------------------------------------------------------------
 *
 *  你只需要修改这个文件，就能更换文字、照片与星云上的位置。
 *  不需要改动 index.html、style.css 或 app.js。
 *
 *  一、照片怎么放？
 *  1. 把照片放进 assets/images/ 文件夹；
 *  2. 在下面对应条目的 src 中填写相对路径，例如：
 *         src: "assets/images/01.jpg",
 *  3. 配文写进 caption，可以换行（使用 \n 或模板字符串）；
 *  4. 日期写进 date，例如 "2024-05-20"。
 *     填写日期后，上一张 / 下一张会按时间自动排序；
 *     日期留空时，则按照本文件中的从上到下顺序排列。
 *
 *  二、星云上的位置
 *  - angle：以星云中心为圆心，向右为 0°，顺时针增加，单位为角度。
 *  - radius：距离星云中心的距离，单位为“星云坐标”，建议 220–490。
 *  - 目前 12 条按三臂四圈排列；新增时建议让同一圈的角度错开 120° 左右。
 *  - 若某一条的 angle / radius 留空或删除，它会自动落到螺旋星云上。
 *
 *  三、新增回忆
 *  复制一整条 { ... }，改掉 id 即可。建议 id 不重复。
 *  超过 12 条时，建议手动填写 angle / radius，避免卡片过于拥挤。
 *  不想展示某一条时，把 hidden 改成 true。
 *
 *  四、替换封面文字
 *  修改下方 site 中的 title、subtitle、enterLabel 即可。
 *
 *  提示：现在所有照片和配文都是空白占位，不会显示任何虚构内容。
 * ------------------------------------------------------------
 */

window.MEMORY_CONFIG = {
  site: {
    title: "罗宵宵的宇宙",
    subtitle: "把散落在时光里的星光，收进同一片宇宙",
    enterLabel: "开启回忆",
    kicker: "A LITTLE UNIVERSE FOR YOU",
  },

  photos: [
    {
      id: "01",
      src: "assets/images/2025.1.1.jpg",
      title: "初识",
      caption: "真正认识你是由于一次同为篝火晚会火炬手的契机，原来你是这样子的入",
      date: "2025.1.1",
      angle: -25,
      radius: 220,
      alt: "",
      hidden: false,
    },
    {
      id: "02",
      src: "assets/images/2025.1.28.jpg",
      title: "奶龙",
      caption: "被罗宵宵发现吴增创喜欢奶龙后，罗宵宵送了个吴增创喜欢的奶龙气球，然后好像吴槿艺也很喜欢？",
      date: "2025.1.28",
      angle: 95,
      radius: 220,
      alt: "",
      hidden: false,
    },
    {
      id: "03",
      src: "assets/images/2025.6.9.jpg",
      title: "合影",
      caption: "我们的第一张正版合影（元旦那个是盗版），弥补了成人礼的遗憾，但是为什么上大学后那么多机会却好像再也没有，挠头",
      date: "2025.6.9",
      angle: 215,
      radius: 220,
      alt: "",
      hidden: false,
    },
    {
      id: "04",
      src: "assets/images/2025.7.6.jpg",
      title: "gift",
      caption: "没想到新历生日也能吃上蛋糕，还收到了手工礼物，罗宵宵真是手工达人，\n第一次收到生日礼物还是很开心（应该是第一次吧？或许xxs时期有？不过我还是想吃）",
      date: "2025.7.6",
      angle: 50,
      radius: 310,
      alt: "",
      hidden: false,
    },
    {
      id: "05",
      src: "assets/images/2025.10.4.1.jpg",
      title: "国庆",
      caption: "去年国庆我们一起去了欢乐谷还有花卉小观园，虽然好像没玩多少娱乐设施，得玩跳楼机也还行吧，不过宵宵好像有点不太行？",
      date: "2026.10.4",
      angle: 170,
      radius: 310,
      alt: "",
      hidden: false,
    },
    {
      id: "06",
      src: "assets/images/2025.10.4.2.jpg",
      title: "射击",
      caption: "看完打铁花后的宵将军，无情地向海上开炮，旁边的小兵都惊叹",
      date: "2025.10.4",
      angle: 290,
      radius: 310,
      alt: "",
      hidden: false,
    },
    {
      id: "07",
      src: "assets/images/2026.1.1.jpg",
      title: "滑雪",
      caption: "这是我们的第二个元旦，我们体验了人生中第一次滑雪，宵宵好强。能直接坐下去，而我总是摔倒。而且好像撞到了bit老师。。",
      date: "2026.1.1",
      angle: 125,
      radius: 400,
      alt: "",
      hidden: false,
    },
    {
      id: "08",
      src: "assets/images/2026.1.14.jpg",
      title: "良乡",
      caption: "第一次去良乡，而且是去看宵宵复习，呃呃好像也没教会什么",
      date: "2026.1.14",
      angle: 245,
      radius: 400,
      alt: "",
      hidden: false,
    },
    {
      id: "09",
      src: "assets/images/2026.1.18.jpg",
      title: "京城",
      caption: "这一天我们去了景山公园，天坛，缓解期末考试后的痛苦",
      date: "2026.1.18",
      angle: 5,
      radius: 400,
      alt: "",
      hidden: false,
    },
    {
      id: "10",
      src: "assets/images/2026.1.19.jpg",
      title: "出发",
      caption: "lets go！",
      date: "2026.1.19",
      angle: 200,
      radius: 490,
      alt: "",
      hidden: false,
    },
    {
      id: "11",
      src: "assets/images/2026.1.20.jpg",
      title: "杭州",
      caption: "太巧了，第一次来杭州就碰到雪了，不过那次雪中骑行没有记录TvT，不过看了雪中灵隐寺，还有个乌黑的西湖",
      date: "2026.1.20",
      angle: 320,
      radius: 490,
      alt: "",
      hidden: false,
    },
    {
      id: "12",
      src: "assets/images/2026.1.21.jpg",
      title: "苏州",
      caption: "苏州，好强，拙政园、狮子林、还有西方之门好强，蟹黄面也还行吧",
      date: "2026.1.21",
      angle: 80,
      radius: 490,
      alt: "",
      hidden: false,
    },
    {
      id: "13",
      src: "assets/images/2026.1.22.jpg",
      title: "旅途",
      caption: "睡觉的宵宵",
      date: "2026.1.22",
      angle: 275,
      radius: 520,
      alt: "",
      hidden: false,
    },
    {
      id: "14",
      src: "assets/images/2026.1.23.jpg",
      title: "南京",
      caption: "中山陵好累，爬山好累，那几天我脚都好有感觉，可是宵宵比我强，我还是太弱了",
      date: "2026.1.23",
      angle: 180,
      radius: 440,
      alt: "",
      hidden: false,
    },
    {
      id: "15",
      src: "assets/images/2026.2.11.jpg",
      title: "抓住",
      caption: "对，就这样",
      date: "2026.2.11",
      angle: 105,
      radius: 500,
      alt: "",
      hidden: false,
    },
    {
      id: "16",
      src: "assets/images/2026.2.16.jpg",
      title: "骑兵",
      caption: "宵将军征服猎犬",
      date: "2026.2.11",
      angle: 160,
      radius: 550,
      alt: "",
      hidden: false,
    },
    {
      id: "17",
      src: "assets/images/2026.3.29.jpg",
      title: "玉渊潭",
      caption: "在樱花全盛时期，我们去玉渊潭赏春，不过为什么中途可以下雨",
      date: "",
      angle: 20,
      radius: 580,
      alt: "",
      hidden: false,
    },
    {
      id: "18",
      src: "assets/images/2026.5.9.jpg",
      title: "撞车",
      caption: "正是江南好风景，落花时节又逢君",
      date: "2026.5,9",
      angle: 0,
      radius: 660,
      alt: "",
      hidden: false,
    },
    {
      id: "19",
      src: "assets/images/2026.5.16.jpg",
      title: "北理工正版",
      caption: "不小心又能撞车，这次又和宵宵偷luan进校园，呃呃，好像没正常程序过，我的菜好难吃，罗宵宵的菜好好吃",
      date: "2026.5.16",
      angle: 80,
      radius: 600,
      alt: "",
      hidden: false,
    },
    {
      id: "20",
      src: "assets/images/2026.8.10.jpg",
      title: "学车",
      caption: "由于吴增创总是忘记充电，所以罗宵宵总是得充电",
      date: "2026.8.10",
      angle: 240,
      radius: 490,
      alt: "",
      hidden: false,
    },
    {
      id: "21",
      src: "assets/images/2026.10.2.jpg",
      title: "海",
      caption: "海边边的小女孩",
      date: "2026.10.2",
      angle: 300,
      radius: 550,
      alt: "",
      hidden: false,
    },
    {
      id: "22",
      src: "assets/images/2026.10.4.jpg",
      title: "山海",
      caption: "好玩",
      date: "2026.10.4",
      angle: 180,
      radius: 660,
      alt: "",
      hidden: false,
    },
    {
      id: "23",
      src: "assets/images/2026.10.8.jpg",
      title: "gift2",
      caption: "这个罗宵宵又动用她那最强的diy能力，这一次竟然是一把ak，我好喜欢，史上最强生日礼物",
      date: "",
      angle: 90,
      radius: 700,
      alt: "",
      hidden: false,
    },
    {
      id: "24",
      src: "assets/images/2026.9.23.jpg",
      title: "抄手",
      caption: "这一天陪宵宵上课，概率论。然后吃了抄手",
      date: "2026.9.23",
      angle: 180,
      radius: 660,
      alt: "",
      hidden: false,
    },
  ],
};
