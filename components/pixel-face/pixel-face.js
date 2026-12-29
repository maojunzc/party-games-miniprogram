const { getAvatarById } = require('../../utils/catalog.js');

// 10×10 像素半身像：不同发型、穿搭与配饰，用于列表、房间、对局与结算
function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  let r = Math.round(((n >> 16) & 255) * factor);
  let g = Math.round(((n >> 8) & 255) * factor);
  let b = Math.round((n & 255) * factor);
  r = Math.min(255, Math.max(0, r));
  g = Math.min(255, Math.max(0, g));
  b = Math.min(255, Math.max(0, b));
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function paintAvatar(a) {
  const G = 10;
  const grid = new Array(G * G).fill(null);
  const set = (x, y, color) => {
    if (x < 0 || y < 0 || x >= G || y >= G) return;
    grid[y * G + x] = color;
  };
  const rect = (x, y, w, h, color) => {
    for (let yy = y; yy < y + h; yy += 1) {
      for (let xx = x; xx < x + w; xx += 1) set(xx, yy, color);
    }
  };

  const skin = a.skin;
  const skinShade = shade(skin, 0.84);
  const hair = a.hair;
  const hairLight = shade(hair, 1.35);
  const shirt = a.shirt;
  const shirtShade = shade(shirt, 0.82);
  const shirtLight = shade(shirt, 1.28);
  const eye = '#1b1426';
  const mouth = '#b4544c';
  const blush = '#f3a690';
  const style = a.hairStyle || 'short';
  const accessory = a.accessory || 'none';

  // ---- 后层头发 ----
  if (style === 'bob') {
    rect(1, 1, 8, 6, hair);
    rect(0, 2, 1, 4, hair);
    rect(9, 2, 1, 4, hair);
  } else if (style === 'long') {
    rect(1, 1, 8, 6, hair);
    rect(0, 2, 2, 7, hair);
    rect(8, 2, 2, 7, hair);
    set(1, 8, hair);
    set(8, 8, hair);
  } else if (style === 'twin') {
    rect(1, 1, 8, 5, hair);
    rect(0, 2, 2, 3, hair);
    rect(8, 2, 2, 3, hair);
    set(0, 5, hair);
    set(9, 5, hair);
    set(1, 2, hairLight);
    set(8, 2, hairLight);
  } else {
    rect(2, 1, 6, 4, hair);
  }

  // ---- 肩膀与衣服 ----
  rect(1, 8, 8, 2, shirt);
  rect(0, 9, 10, 1, shirtShade);
  rect(1, 8, 2, 1, shirtLight);
  rect(7, 8, 2, 1, shirtShade);
  // 领口
  rect(4, 8, 2, 1, shirtLight);
  set(3, 8, shirtShade);
  set(6, 8, shirtShade);
  // 脖子
  rect(4, 7, 2, 1, skinShade);
  set(3, 7, shirt);
  set(6, 7, shirt);

  // ---- 耳朵与脸 ----
  rect(2, 2, 6, 6, skin);
  set(2, 2, null);
  set(7, 2, null);
  set(2, 7, null);
  set(7, 7, null);
  set(1, 4, skin);
  set(1, 5, skinShade);
  set(8, 4, skin);
  set(8, 5, skinShade);

  // ---- 前层头发（刘海 / 鬓角）----
  if (accessory !== 'beanie') {
    if (style === 'spiky') {
      set(2, 0, hair);
      set(4, 0, hair);
      set(5, 0, hair);
      set(7, 0, hair);
      rect(2, 1, 6, 1, hair);
      set(2, 2, hair);
      set(3, 2, hair);
      set(6, 2, hair);
      set(7, 2, hair);
      set(2, 3, hair);
      set(7, 3, hair);
      set(4, 1, hairLight);
    } else if (style === 'short') {
      rect(3, 0, 4, 1, hair);
      rect(2, 1, 6, 1, hair);
      rect(2, 2, 6, 1, hair);
      set(2, 3, hair);
      set(7, 3, hair);
      set(3, 1, hairLight);
    } else if (style === 'bob') {
      rect(3, 0, 4, 1, hair);
      rect(2, 1, 6, 1, hair);
      rect(2, 2, 6, 1, hair);
      set(1, 2, hair);
      set(8, 2, hair);
      set(1, 3, hair);
      set(8, 3, hair);
      set(1, 4, hair);
      set(8, 4, hair);
      set(3, 1, hairLight);
    } else if (style === 'twin') {
      rect(3, 0, 4, 1, hair);
      rect(2, 1, 6, 1, hair);
      set(3, 2, hair);
      set(4, 2, hair);
      set(5, 2, hair);
      set(6, 2, hair);
      set(2, 3, hair);
      set(7, 3, hair);
      set(4, 1, hairLight);
    } else if (style === 'long') {
      rect(3, 0, 4, 1, hair);
      rect(2, 1, 6, 1, hair);
      rect(2, 2, 6, 1, hair);
      set(1, 3, hair);
      set(8, 3, hair);
      set(1, 4, hair);
      set(8, 4, hair);
      set(1, 5, hair);
      set(8, 5, hair);
      set(1, 6, hair);
      set(8, 6, hair);
      set(1, 7, hair);
      set(8, 7, hair);
      set(3, 1, hairLight);
    }
  }
  // 头顶小呆毛
  if (style === 'short' || style === 'spiky') set(5, 0, hair);

  // ---- 配饰（帽子 / 耳机 / 蝴蝶结）----
  if (accessory === 'beanie') {
    const hat = '#ffd257';
    const hatShade = '#e4b43c';
    rect(3, 0, 4, 1, hat);
    rect(2, 1, 6, 1, hat);
    rect(1, 2, 8, 1, hatShade);
    rect(4, 0, 2, 1, '#fff4de'); // 毛球
    set(2, 1, hatShade);
    set(7, 1, hatShade);
  }

  if (accessory === 'headphones') {
    const cup = '#ffd257';
    const cupShade = '#e4b43c';
    rect(3, 0, 4, 1, '#2a2342');
    set(2, 1, '#2a2342');
    set(7, 1, '#2a2342');
    rect(0, 4, 2, 2, cup);
    rect(8, 4, 2, 2, cup);
    set(1, 5, cupShade);
    set(8, 5, cupShade);
    set(0, 4, cupShade);
    set(9, 4, cupShade);
  }

  if (accessory === 'bow') {
    const bow = '#ffd257';
    set(7, 1, bow);
    set(8, 1, bow);
    set(8, 2, shade(bow, 0.88));
    set(9, 2, bow);
  }

  // ---- 五官 ----
  set(3, 4, eye);
  set(6, 4, eye);
  set(3, 3, hair);
  set(6, 3, hair);
  set(2, 5, blush);
  set(7, 5, blush);
  set(4, 6, mouth);
  set(5, 6, mouth);

  if (accessory === 'glasses') {
    const frame = '#26304a';
    // 圆框眼镜：两只 3×3 镜框 + 鼻梁
    set(2, 3, frame);
    set(3, 3, frame);
    set(4, 3, frame);
    set(2, 4, frame);
    set(4, 4, frame);
    set(2, 5, frame);
    set(3, 5, frame);
    set(4, 5, frame);
    set(5, 3, frame);
    set(6, 3, frame);
    set(7, 3, frame);
    set(5, 4, frame);
    set(7, 4, frame);
    set(5, 5, frame);
    set(6, 5, frame);
    set(7, 5, frame);
    // 镜片反光（保留眼睛格子）
    set(3, 3, '#fff4de');
    set(6, 3, '#fff4de');
    set(3, 4, eye);
    set(6, 4, eye);
    // 让眉毛与鼻梁更自然
    set(4, 3, frame);
    set(5, 3, frame);
  }

  return grid.map(function (color, idx) {
    return { id: idx, color: color || 'transparent' };
  });
}

Component({
  properties: {
    avatarId: { type: Number, value: 0 },
    size: { type: Number, value: 72 },
    radius: { type: Number, value: 20 }
  },

  data: {
    cells: [],
    bgStyle: ''
  },

  lifetimes: {
    attached() {
      this.build(this.data.avatarId);
    }
  },

  observers: {
    avatarId(val) {
      this.build(val);
    }
  },

  methods: {
    build(id) {
      const a = getAvatarById(id);
      this.setData({
        cells: paintAvatar(a),
        bgStyle: 'background: linear-gradient(140deg, ' + (a.bg1 || '#3a2b52') + ' 0%, ' + (a.bg2 || '#17122a') + ' 100%);'
      });
    }
  }
});
