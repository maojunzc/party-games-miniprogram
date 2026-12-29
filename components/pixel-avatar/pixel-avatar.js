const { PixelRenderer } = require('../../utils/pixel3d.js');

Component({
  options: { multipleSlots: false },
  properties: {
    size: { type: Number, value: 200 },
    skin: { type: String, value: '#f0c08a' },
    shirt: { type: String, value: '#4a90d9' },
    pants: { type: String, value: '#2c3e50' },
    mood: { type: String, value: 'idle' },
    rotation: { type: Number, value: 0 }
  },

  data: {
    canvasId: 'pixel3d_' + Math.random().toString(36).slice(2, 8)
  },

  lifetimes: {
    attached() {
      this._destroyed = false;
      this._anim = null;
      this._timer = null;
      wx.nextTick(() => this._init());
    },
    detached() {
      this._destroyed = true;
      this._stopLoop();
      this._canvas = null;
      this._renderer = null;
    }
  },

  observers: {
    'skin, shirt, pants, mood': function (skin, shirt, pants, mood) {
      if (this._renderer) {
        this._renderer.colors = { skin: skin, shirt: shirt, pants: pants };
        this._renderer.mood = mood;
      }
    }
  },

  methods: {
    _init() {
      const query = this.createSelectorQuery();
      query.select('#' + this.data.canvasId).fields({ node: true, size: true }).exec((res) => {
        if (this._destroyed || !res || !res[0] || !res[0].node) return;
        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        let dpr = 2;
        try {
          dpr = wx.getWindowInfo().pixelRatio || 2;
        } catch (e) {
          dpr = 2;
        }
        canvas.width = res[0].width * dpr;
        canvas.height = res[0].height * dpr;
        ctx.scale(dpr, dpr);

        this._canvas = canvas;
        this._renderer = new PixelRenderer({
          ctx: ctx,
          width: res[0].width,
          height: res[0].height,
          colors: {
            skin: this.data.skin,
            shirt: this.data.shirt,
            pants: this.data.pants
          },
          mood: this.data.mood
        });
        this._startLoop();
      });
    },

    _startLoop() {
      const raf = this._canvas && this._canvas.requestAnimationFrame
        ? this._canvas.requestAnimationFrame.bind(this._canvas)
        : null;

      const tick = (t) => {
        if (this._destroyed || !this._renderer) return;
        const time = typeof t === 'number' ? t : Date.now();
        this._renderer.draw({
          angle: this.data.rotation + time * 0.0005,
          breathe: Math.sin(time * 0.004) * 0.04
        });
        if (raf) this._anim = raf(tick);
        else this._timer = setTimeout(() => tick(Date.now()), 33);
      };

      if (raf) this._anim = raf(tick);
      else this._timer = setTimeout(() => tick(Date.now()), 33);
    },

    _stopLoop() {
      if (this._anim && this._canvas && this._canvas.cancelAnimationFrame) {
        this._canvas.cancelAnimationFrame(this._anim);
      }
      if (this._timer) clearTimeout(this._timer);
      this._anim = null;
      this._timer = null;
    }
  }
});
