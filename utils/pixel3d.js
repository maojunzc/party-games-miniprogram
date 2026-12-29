/**
 * 轻量 3D 像素人渲染器（Canvas 2D 伪 3D）
 * -------------------------------------------------------
 * 思路：用一个体素化的"方块小人"模型，按正交投影渲染。
 * 每个体素是一个小方块，通过绕 Y 轴旋转后做投影排序，
 * 让前后遮挡正确，配合明暗着色呈现"3D 像素人"质感。
 *
 * 模型定义：由一系列体素 [x, y, z, part] 组成
 * part: 'head' | 'body' | 'arm' | 'leg' | 'hat'
 */

const BLOCK = 12; // 单像素块尺寸（px）

// 基础体型（voxel 网格，1=块）
const MODEL = {
  head: [ // 4x3x4 方块头
    [0,0,0],[1,0,0],[2,0,0],[3,0,0],
    [0,1,0],[3,1,0], [0,1,3],[3,1,3],
    [0,2,0],[1,2,0],[2,2,0],[3,2,0]
  ],
  body: [ // 躯干
    [0,0,0],[1,0,0],[2,0,0],[3,0,0],
    [0,1,0],[3,1,0],[0,1,3],[3,1,3],
    [0,2,0],[1,2,0],[2,2,0],[3,2,0]
  ],
  leg: [
    [0,0,0],[1,0,0],[2,0,0],[3,0,0]
  ],
  arm: [
    [0,0,0]
  ]
};

// 颜色明暗：对每个面按光照方向打明暗
function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.min(255, r * factor) | 0;
  g = Math.min(255, g * factor) | 0;
  b = Math.min(255, b * factor) | 0;
  return `rgb(${r},${g},${b})`;
}

class PixelRenderer {
  constructor({ ctx, width, height, colors, mood }) {
    this.ctx = ctx;
    this.w = width;
    this.h = height;
    this.colors = colors;
    this.mood = mood;
    // 组装小人的体素清单
    this.voxels = this._build();
  }

  _build() {
    const list = [];
    const push = (pts, ox, oy, oz, part) => {
      pts.forEach(p => list.push({ x: p[0] + ox, y: p[1] + oy, z: p[2] + oz, part }));
    };
    // 头：4x3x4，放在上方
    push(MODEL.head, 1, 8, 1, 'head');
    // 身体：4x3x4
    push(MODEL.body, 1, 5, 1, 'body');
    // 腿：两条
    push(MODEL.leg, 1, 1, 1, 'leg');
    push(MODEL.leg, 3, 1, 1, 'leg');
    // 手臂：两侧垂下（带呼吸摆动）
    push(MODEL.arm, 0, 5, 2, 'arm');
    push(MODEL.arm, 5, 5, 2, 'arm');
    return list;
  }

  _partColor(part) {
    switch (part) {
      case 'head': return this.colors.skin;
      case 'body': return this.colors.shirt;
      case 'leg': return this.colors.pants;
      case 'arm': return shade(this.colors.shirt, 0.85);
      default: return '#999';
    }
  }

  draw({ angle, breathe }) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.fillStyle = 'rgba(26,26,46,0)';

    const cos = Math.cos(angle), sin = Math.sin(angle);
    // 按画布尺寸自适应放大并垂直居中，避免像素人在大画布里过小
    const scale = Math.max(2.4, Math.min(this.w, this.h) / 13.5);
    const cx = this.w / 2;
    const cy = this.h / 2 + scale * 0.6;

    // 投影：绕 Y 轴旋转，用 z 排序实现深度
    const projected = this.voxels.map(v => {
      // 归一化坐标（以中心为原点）
      const x = v.x - 2.5, y = v.y - 6, z = v.z - 1.5;
      // 绕 Y 轴
      const rx = x * cos - z * sin;
      const rz = x * sin + z * cos;
      return {
        sx: cx + rx * scale,
        sy: cy + y * scale - breathe * scale,
        depth: rz,
        part: v.part
      };
    });

    // 远的先画（深度排序）
    projected.sort((a, b) => a.depth - b.depth);

    projected.forEach(p => {
      const size = BLOCK;
      // 简单明暗：根据深度让远的更暗
      const light = 1 - Math.min(0.3, Math.abs(p.depth) * 0.08);
      ctx.fillStyle = shade(this._partColor(p.part), light);
      ctx.fillRect(p.sx - size / 2, p.sy - size / 2, size, size);
    });

    // 给脸加个眼睛（正面情绪）
    if (this.mood !== 'idle') {
      ctx.fillStyle = '#000';
      ctx.fillRect(cx - 8, cy - 50, 4, 4);
      ctx.fillRect(cx + 4, cy - 50, 4, 4);
    }
  }
}

module.exports = { PixelRenderer, BLOCK };
