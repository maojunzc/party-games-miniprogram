const { getAvatarById } = require('../../utils/catalog.js');

Component({
  properties: {
    avatarId: { type: Number, value: 0 },
    size: { type: Number, value: 72 },
    radius: { type: Number, value: 20 }
  },

  data: {
    cells: []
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
      const BG = '#2c2446';
      const EYE = '#1b1426';
      const MOUTH = '#b95b50';
      const HAIR = a.hair;
      const SKIN = a.skin;
      const SHIRT = a.shirt;
      const BROW = '#ffffff';

      const rows = [
        [BG, HAIR, HAIR, HAIR, HAIR, HAIR, HAIR, BG],
        [HAIR, HAIR, HAIR, HAIR, HAIR, HAIR, HAIR, HAIR],
        [HAIR, SKIN, SKIN, SKIN, SKIN, SKIN, SKIN, HAIR],
        [HAIR, SKIN, EYE, SKIN, SKIN, EYE, SKIN, HAIR],
        [HAIR, SKIN, SKIN, SKIN, SKIN, SKIN, SKIN, HAIR],
        [BG, SKIN, SKIN, MOUTH, MOUTH, SKIN, SKIN, BG],
        [BG, SHIRT, SHIRT, SHIRT, SHIRT, SHIRT, SHIRT, BG],
        [BG, SHIRT, SHIRT, BG, BG, SHIRT, SHIRT, BG]
      ];

      const variant = Number(id) % 4;
      if (variant === 1) {
        rows[5][1] = HAIR;
        rows[5][6] = HAIR;
        rows[2][0] = HAIR;
        rows[2][7] = HAIR;
      } else if (variant === 2) {
        rows[0][0] = HAIR;
        rows[0][7] = HAIR;
        rows[3][1] = BROW;
        rows[3][6] = BROW;
        rows[1][2] = SHIRT;
        rows[1][3] = SHIRT;
        rows[1][4] = SHIRT;
        rows[1][5] = SHIRT;
      } else if (variant === 3) {
        rows[1][2] = SKIN;
        rows[1][3] = HAIR;
        rows[1][4] = HAIR;
        rows[1][5] = SKIN;
        rows[2][1] = HAIR;
        rows[2][6] = HAIR;
      }

      const cells = [];
      for (let r = 0; r < rows.length; r += 1) {
        for (let c = 0; c < rows[r].length; c += 1) {
          cells.push({ id: r * 8 + c, color: rows[r][c] });
        }
      }
      this.setData({ cells: cells });
    }
  }
});
