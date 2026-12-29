// 本地演示房间与脚本玩家生成（正式版由云函数按房间座位下发）

const DEMO_ROOM_CODE = '482913';

const BOT_SEEDS = [
  { id: 'bot_xiaoman', name: '小满', avatarId: 1 },
  { id: 'bot_ache', name: '阿澈', avatarId: 2 },
  { id: 'bot_keke', name: '可可', avatarId: 5 }
];

function buildBots() {
  return BOT_SEEDS.map(function (b) {
    return { id: b.id, name: b.name, short: b.name, avatarId: b.avatarId, isMe: false };
  });
}

function buildPlayers(user) {
  const me = {
    id: user.userId,
    name: user.nickname + '（你）',
    short: user.nickname,
    avatarId: user.avatarId,
    isMe: true
  };
  return [me].concat(buildBots());
}

function makeRoomCode() {
  return DEMO_ROOM_CODE;
}

module.exports = {
  DEMO_ROOM_CODE,
  BOT_SEEDS,
  buildBots,
  buildPlayers,
  makeRoomCode
};
