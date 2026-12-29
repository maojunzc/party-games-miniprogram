// 全局静态内容：头像、玩法、卡牌、问题与通用工具

const AVATARS = [
  { id: 0, key: 'coral', name: '珊瑚红', skin: '#f6c99f', hair: '#34221b', shirt: '#ff6b5e', pants: '#3b2f63', bg1: '#4a2b46', bg2: '#1c1533', hairStyle: 'short', accessory: 'none' },
  { id: 1, key: 'mint', name: '薄荷绿', skin: '#ffd8b6', hair: '#5e371f', shirt: '#62e6c0', pants: '#2c3e5c', bg1: '#204541', bg2: '#111b2c', hairStyle: 'bob', accessory: 'none' },
  { id: 2, key: 'sun', name: '元气黄', skin: '#e0aa7d', hair: '#17131f', shirt: '#ffd257', pants: '#43325f', bg1: '#493b22', bg2: '#1c1733', hairStyle: 'spiky', accessory: 'glasses' },
  { id: 3, key: 'lilac', name: '香芋紫', skin: '#ffe0c7', hair: '#bb443d', shirt: '#b99cff', pants: '#2b3358', bg1: '#46294d', bg2: '#1b1433', hairStyle: 'twin', accessory: 'bow' },
  { id: 4, key: 'sky', name: '天空蓝', skin: '#eab98f', hair: '#24213f', shirt: '#75baff', pants: '#2f3a57', bg1: '#1e3352', bg2: '#12172a', hairStyle: 'short', accessory: 'headphones' },
  { id: 5, key: 'lime', name: '青柠绿', skin: '#f8cfa8', hair: '#4a2b1b', shirt: '#a6e36b', pants: '#3b3154', bg1: '#29422e', bg2: '#121d24', hairStyle: 'short', accessory: 'beanie' },
  { id: 6, key: 'peach', name: '蜜桃粉', skin: '#f5bf9b', hair: '#803f2d', shirt: '#ff9d7e', pants: '#3d3358', bg1: '#522d3b', bg2: '#22152b', hairStyle: 'long', accessory: 'bow' },
  { id: 7, key: 'ice', name: '冰川蓝', skin: '#ffe5d2', hair: '#26354f', shirt: '#9be7ee', pants: '#2e3954', bg1: '#213a4d', bg2: '#131a2c', hairStyle: 'bob', accessory: 'glasses' }
];

const GAMES = [
  {
    key: 'undercover',
    name: '谁是卧底',
    badge: '现有玩法',
    desc: '平民、卧底与白板，一句话描述加投票找出卧底。',
    tags: ['3–8 人', '描述 + 投票'],
    route: '/pages/undercover/home/home',
    theme: 'violet'
  },
  {
    key: 'forehead',
    name: '脑门贴贴',
    badge: '新玩法',
    desc: '全桌都知道你是什么，除了你自己。问一个是非问题，抢答你的脑门卡。',
    tags: ['2–8 人', '5 回合', '口头问答'],
    route: '/pages/forehead/home/home',
    theme: 'coral'
  }
];

const CARDS = [
  { id: 'panda', name: '熊猫', emoji: '🐼', attr: { animal: 1, edible: 0, handheld: 0, home: 0, moves: 1, bigger: 1 } },
  { id: 'strawberry', name: '草莓', emoji: '🍓', attr: { animal: 0, edible: 1, handheld: 1, home: 1, moves: 0, bigger: 0 } },
  { id: 'bike', name: '自行车', emoji: '🚲', attr: { animal: 0, edible: 0, handheld: 0, home: 1, moves: 1, bigger: 1 } },
  { id: 'umbrella', name: '雨伞', emoji: '☂️', attr: { animal: 0, edible: 0, handheld: 1, home: 1, moves: 0, bigger: 1 } },
  { id: 'guitar', name: '吉他', emoji: '🎸', attr: { animal: 0, edible: 0, handheld: 0, home: 1, moves: 0, bigger: 1 } },
  { id: 'clock', name: '闹钟', emoji: '⏰', attr: { animal: 0, edible: 0, handheld: 1, home: 1, moves: 0, bigger: 0 } },
  { id: 'pizza', name: '披萨', emoji: '🍕', attr: { animal: 0, edible: 1, handheld: 1, home: 1, moves: 0, bigger: 1 } },
  { id: 'moon', name: '月亮', emoji: '🌙', attr: { animal: 0, edible: 0, handheld: 0, home: 0, moves: 0, bigger: 1 } },
  { id: 'rocket', name: '火箭', emoji: '🚀', attr: { animal: 0, edible: 0, handheld: 0, home: 0, moves: 1, bigger: 1 } },
  { id: 'whale', name: '鲸鱼', emoji: '🐳', attr: { animal: 1, edible: 0, handheld: 0, home: 0, moves: 1, bigger: 1 } },
  { id: 'bee', name: '蜜蜂', emoji: '🐝', attr: { animal: 1, edible: 0, handheld: 1, home: 0, moves: 1, bigger: 0 } },
  { id: 'apple', name: '苹果', emoji: '🍎', attr: { animal: 0, edible: 1, handheld: 1, home: 1, moves: 0, bigger: 0 } },
  { id: 'football', name: '足球', emoji: '⚽', attr: { animal: 0, edible: 0, handheld: 1, home: 1, moves: 1, bigger: 0 } },
  { id: 'coffee', name: '咖啡', emoji: '☕', attr: { animal: 0, edible: 1, handheld: 1, home: 1, moves: 0, bigger: 0 } },
  { id: 'glasses', name: '眼镜', emoji: '👓', attr: { animal: 0, edible: 0, handheld: 1, home: 1, moves: 0, bigger: 0 } },
  { id: 'headphone', name: '耳机', emoji: '🎧', attr: { animal: 0, edible: 0, handheld: 1, home: 1, moves: 0, bigger: 0 } },
  { id: 'key', name: '钥匙', emoji: '🔑', attr: { animal: 0, edible: 0, handheld: 1, home: 1, moves: 0, bigger: 0 } },
  { id: 'candle', name: '蜡烛', emoji: '🕯️', attr: { animal: 0, edible: 0, handheld: 1, home: 1, moves: 0, bigger: 0 } },
  { id: 'icecream', name: '冰淇淋', emoji: '🍦', attr: { animal: 0, edible: 1, handheld: 1, home: 1, moves: 0, bigger: 0 } },
  { id: 'cat', name: '猫', emoji: '🐱', attr: { animal: 1, edible: 0, handheld: 1, home: 1, moves: 1, bigger: 0 } },
  { id: 'dino', name: '恐龙', emoji: '🦕', attr: { animal: 1, edible: 0, handheld: 0, home: 0, moves: 1, bigger: 1 } },
  { id: 'camera', name: '相机', emoji: '📷', attr: { animal: 0, edible: 0, handheld: 1, home: 1, moves: 0, bigger: 0 } },
  { id: 'balloon', name: '气球', emoji: '🎈', attr: { animal: 0, edible: 0, handheld: 1, home: 1, moves: 0, bigger: 0 } },
  { id: 'watermelon', name: '西瓜', emoji: '🍉', attr: { animal: 0, edible: 1, handheld: 0, home: 1, moves: 0, bigger: 1 } }
];

const QUESTIONS = [
  { id: 'animal', icon: '🐾', text: '是动物吗？', hint: '真的、活的动物', attr: 'animal' },
  { id: 'edible', icon: '🍽️', text: '能吃或喝吗？', hint: '食物、饮料都算', attr: 'edible' },
  { id: 'handheld', icon: '✋', text: '能轻松拿在手里吗？', hint: '一只手就能拿起', attr: 'handheld' },
  { id: 'home', icon: '🏠', text: '家里常见吗？', hint: '普通家庭里常有', attr: 'home' },
  { id: 'moves', icon: '🏃', text: '它会动吗？', hint: '自己能移动或被开动', attr: 'moves' },
  { id: 'bigger', icon: '📏', text: '比手掌大吗？', hint: '比成年人手掌更大', attr: 'bigger' }
];

function getAvatarById(id) {
  const n = Number(id);
  for (let i = 0; i < AVATARS.length; i += 1) {
    if (AVATARS[i].id === n) return AVATARS[i];
  }
  return AVATARS[0];
}

function getCardById(id) {
  for (let i = 0; i < CARDS.length; i += 1) {
    if (CARDS[i].id === id) return CARDS[i];
  }
  return null;
}

function getQuestionByKey(key) {
  for (let i = 0; i < QUESTIONS.length; i += 1) {
    if (QUESTIONS[i].id === key) return QUESTIONS[i];
  }
  return null;
}

function shuffle(list) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function maskPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length !== 11) return raw || '';
  return digits.slice(0, 3) + '****' + digits.slice(7);
}

function normalizePhone(raw) {
  return String(raw || '').replace(/\D/g, '').slice(0, 11);
}

function formatTime(date) {
  const d = date || new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

module.exports = {
  AVATARS,
  GAMES,
  CARDS,
  QUESTIONS,
  getAvatarById,
  getCardById,
  getQuestionByKey,
  shuffle,
  maskPhone,
  normalizePhone,
  formatTime
};
