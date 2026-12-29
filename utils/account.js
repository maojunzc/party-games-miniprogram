// 本地账号、会话与角色权限服务（测试版用 storage 模拟云端）
// 正式版应替换为：wx.login + getPhoneNumber + 云函数校验，前端只拿裁剪后的资料。

const { maskPhone, normalizePhone, formatTime } = require('./catalog.js');

const USERS_KEY = 'party_users_v1';
const SESSION_KEY = 'party_session_v1';

const ROLE_LABELS = {
  user: '普通用户',
  admin: '管理员',
  super_admin: '超级管理员'
};

const ADMIN_PHONE = '13800000001';
const DEMO_PHONE = '13800005621';

function nowIso() {
  return new Date().toISOString();
}

function seedUsers() {
  return [
    {
      userId: 'u_admin',
      nickname: '派对主理人',
      avatarId: 2,
      avatarUrl: '',
      phone: ADMIN_PHONE,
      role: 'super_admin',
      status: 'active',
      createdAt: '2026-12-29T00:00:00.000Z',
      lastLoginAt: '2026-12-29T00:00:00.000Z'
    },
    {
      userId: 'u_man',
      nickname: '阿满',
      avatarId: 0,
      avatarUrl: '',
      phone: '13800005621',
      role: 'user',
      status: 'active',
      createdAt: '2026-12-29T00:00:00.000Z',
      lastLoginAt: '2026-12-29T00:00:00.000Z'
    },
    {
      userId: 'u_man2',
      nickname: '小满',
      avatarId: 1,
      avatarUrl: '',
      phone: '13800005622',
      role: 'user',
      status: 'active',
      createdAt: '2026-12-29T00:00:00.000Z',
      lastLoginAt: '2026-12-29T00:00:00.000Z'
    },
    {
      userId: 'u_che',
      nickname: '阿澈',
      avatarId: 3,
      avatarUrl: '',
      phone: '13800005623',
      role: 'user',
      status: 'active',
      createdAt: '2026-12-29T00:00:00.000Z',
      lastLoginAt: '2026-12-29T00:00:00.000Z'
    }
  ];
}

function readUsers() {
  let users = null;
  try {
    users = wx.getStorageSync(USERS_KEY);
  } catch (e) {
    users = null;
  }
  if (!Array.isArray(users) || users.length === 0) {
    users = seedUsers();
    writeUsers(users);
  }
  return users;
}

function writeUsers(users) {
  try {
    wx.setStorageSync(USERS_KEY, users);
  } catch (e) {
    // 本地 storage 失败时保持内存可用，不阻断页面流程
  }
}

function readSessionRaw() {
  try {
    return wx.getStorageSync(SESSION_KEY) || null;
  } catch (e) {
    return null;
  }
}

function writeSessionRaw(session) {
  try {
    if (session) wx.setStorageSync(SESSION_KEY, session);
    else wx.removeStorageSync(SESSION_KEY);
  } catch (e) {
    // ignore
  }
}

function findRawById(userId) {
  const users = readUsers();
  for (let i = 0; i < users.length; i += 1) {
    if (users[i].userId === userId) return users[i];
  }
  return null;
}

function toPublic(raw) {
  if (!raw) return null;
  return {
    userId: raw.userId,
    nickname: raw.nickname,
    avatarId: raw.avatarId,
    avatarUrl: raw.avatarUrl || '',
    role: raw.role,
    roleLabel: ROLE_LABELS[raw.role] || '普通用户',
    phoneMasked: maskPhone(raw.phone),
    status: raw.status,
    createdAt: raw.createdAt
  };
}

function login(payload) {
  const data = payload || {};
  const nickname = String(data.nickname || '').trim();
  const phone = normalizePhone(data.phone);
  const avatarId = Number(data.avatarId) || 0;

  if (!nickname) return { ok: false, error: '先给自己起个用户名' };
  if (nickname.length > 12) return { ok: false, error: '用户名最多 12 个字' };
  if (!/^1\d{10}$/.test(phone)) return { ok: false, error: '请输入 11 位手机号' };

  const users = readUsers();
  let raw = null;
  for (let i = 0; i < users.length; i += 1) {
    if (users[i].phone === phone) {
      raw = users[i];
      break;
    }
  }

  if (raw) {
    if (raw.status === 'disabled') {
      return { ok: false, error: '该账号已被封禁，请联系管理员' };
    }
    raw.lastLoginAt = nowIso();
    writeUsers(users);
  } else {
    raw = {
      userId: 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      nickname,
      avatarId,
      avatarUrl: '',
      phone,
      role: 'user',
      status: 'active',
      createdAt: formatTime(new Date()),
      lastLoginAt: nowIso()
    };
    users.push(raw);
    writeUsers(users);
  }

  writeSessionRaw({ userId: raw.userId, loginAt: nowIso() });
  return { ok: true, user: toPublic(raw), isAdminDemo: raw.role === 'super_admin' };
}

function getSession() {
  const session = readSessionRaw();
  if (!session || !session.userId) return null;
  const raw = findRawById(session.userId);
  if (!raw || raw.status === 'disabled') {
    writeSessionRaw(null);
    return null;
  }
  return toPublic(raw);
}

function logout() {
  writeSessionRaw(null);
}

function updateProfile(userId, patch) {
  const users = readUsers();
  let raw = null;
  for (let i = 0; i < users.length; i += 1) {
    if (users[i].userId === userId) {
      raw = users[i];
      break;
    }
  }
  if (!raw) return { ok: false, error: '账号不存在' };

  const data = patch || {};
  if (typeof data.nickname === 'string') {
    const nick = data.nickname.trim();
    if (!nick) return { ok: false, error: '用户名不能为空' };
    if (nick.length > 12) return { ok: false, error: '用户名最多 12 个字' };
    raw.nickname = nick;
  }
  if (data.avatarId !== undefined) raw.avatarId = Number(data.avatarId) || 0;
  if (data.avatarUrl !== undefined) raw.avatarUrl = data.avatarUrl || '';
  writeUsers(users);
  return { ok: true, user: toPublic(raw) };
}

function permissionsFor(role) {
  const isAdmin = role === 'admin' || role === 'super_admin';
  const isSuper = role === 'super_admin';
  const rows = [
    { label: '修改自己的头像、用户名，查看脱敏手机号', allowed: true },
    { label: '创建 / 加入房间，进入所有已上线玩法', allowed: true },
    { label: '作为房主：设置卡包、开始对局、踢人、转让房主', allowed: true }
  ];
  if (isAdmin) {
    rows.push({ label: '后台查询用户、封禁 / 解封普通账号', allowed: true });
    rows.push({ label: '后台审核卡包与内容、查看操作日志', allowed: true });
  } else {
    rows.push({ label: '管理后台：仅管理员可见，由超级管理员在后台授予', allowed: false });
  }
  if (isSuper) {
    rows.push({ label: '授予 / 撤销管理员，管理后台配置', allowed: true });
  }
  return rows;
}

function requireAdmin(actorId) {
  const actor = findRawById(actorId);
  if (!actor || actor.status !== 'active' || (actor.role !== 'admin' && actor.role !== 'super_admin')) {
    return null;
  }
  return actor;
}

function adminListUsers(actorId) {
  const actor = requireAdmin(actorId);
  if (!actor) return { ok: false, error: '无权访问管理后台' };
  const users = readUsers();
  const list = users.map(function (u) {
    return {
      userId: u.userId,
      nickname: u.nickname,
      avatarId: u.avatarId,
      role: u.role,
      roleLabel: ROLE_LABELS[u.role] || '普通用户',
      status: u.status,
      statusLabel: u.status === 'disabled' ? '已封禁' : '正常',
      phoneMasked: maskPhone(u.phone),
      isSelf: u.userId === actor.userId,
      isSuper: u.role === 'super_admin'
    };
  });
  return {
    ok: true,
    actor: { userId: actor.userId, role: actor.role, roleLabel: ROLE_LABELS[actor.role] },
    users: list
  };
}

function adminAssignRole(actorId, targetId, nextRole) {
  const actor = requireAdmin(actorId);
  if (!actor) return { ok: false, error: '无权访问管理后台' };
  if (actor.role !== 'super_admin') return { ok: false, error: '只有超级管理员可以分配角色' };
  if (actorId === targetId) return { ok: false, error: '不能修改自己的角色' };
  if (nextRole !== 'user' && nextRole !== 'admin') return { ok: false, error: '只能授予或撤销管理员' };

  const users = readUsers();
  let target = null;
  for (let i = 0; i < users.length; i += 1) {
    if (users[i].userId === targetId) {
      target = users[i];
      break;
    }
  }
  if (!target) return { ok: false, error: '用户不存在' };
  if (target.role === 'super_admin') return { ok: false, error: '不能修改超级管理员' };
  target.role = nextRole;
  writeUsers(users);
  return { ok: true, role: nextRole, roleLabel: ROLE_LABELS[nextRole] };
}

function adminSetStatus(actorId, targetId, nextStatus) {
  const actor = requireAdmin(actorId);
  if (!actor) return { ok: false, error: '无权访问管理后台' };
  if (actorId === targetId) return { ok: false, error: '不能封禁自己' };
  if (nextStatus !== 'active' && nextStatus !== 'disabled') return { ok: false, error: '状态不合法' };

  const users = readUsers();
  let target = null;
  for (let i = 0; i < users.length; i += 1) {
    if (users[i].userId === targetId) {
      target = users[i];
      break;
    }
  }
  if (!target) return { ok: false, error: '用户不存在' };
  if (target.role === 'super_admin') return { ok: false, error: '不能封禁超级管理员' };
  if (actor.role === 'admin' && target.role !== 'user') return { ok: false, error: '管理员只能处理普通用户' };

  target.status = nextStatus;
  writeUsers(users);
  return { ok: true, status: nextStatus };
}

function resetDemoData() {
  writeUsers(seedUsers());
  writeSessionRaw(null);
}

module.exports = {
  ROLE_LABELS,
  ADMIN_PHONE,
  DEMO_PHONE,
  login,
  logout,
  getSession,
  updateProfile,
  permissionsFor,
  adminListUsers,
  adminAssignRole,
  adminSetStatus,
  resetDemoData
};
