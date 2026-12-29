const { PixelRenderer } = require('../../utils/pixel3d.js');

Component({
  options: { multipleSlots: false },
  properties: {
    size: { type: Number, value: 200 },       // 画布宽高 rpx
    skin: { type: String, value: '#f0c08a' },
    shirt: { type: String, value: '#4a90d9' },
    pants: { type: String, value: '#2c3e50' },
    mood: { type: String, value: 'idle' },     // idle | happy | surprised
    rotation: { type: Number, value: 0 }      // 水平旋转角度
  },

  data: { canvasId: 'pixel3d_' + Math.random().toString(36).slice(2, 8) },

  lifetimes: {
    attached() {
      // 等待 canvas 布局完成后初始化
      wx.nextTick(() => this._init());
    },
    detached() {
      if (this._anim) cancelAnimationFrame(this._anim);
    }
  },

  methods: {
    _init() {
      const query = this.createSelectorQuery();
      query.select('#' + this.data.canvasId).fields({ node: true, size: true }).exec((res) => {
        if (!res[0]) return;
        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        const dpr = wx.getWindowInfo().pixelRatio || 2;
        canvas.width = res[0].width * dpr;
        canvas.height = res[0].height * dpr;
        ctx.scale(dpr, dpr);

        this._renderer = new PixelRenderer({
          ctx,
          width: res[0].width,
          height: res[0].height,
          colors: {
            skin: this.data.skin,
            shirt: this.data.shirt,
            pants: this.data.pants
          },
          mood: this.data.mood
        });

        this._tick(0);
      });
    },

    _tick(t) {
      // 自动缓慢旋转 + 呼吸动画，模拟"3D 像素人"
      this._renderer.draw({
        angle: this.data.rotation + t * 0.0005,
        breathe: Math.sin(t * 0.004) * 0.04
      });
      this._anim = requestAnimationFrame(this._tick.bind(this));
    }
  }
});
