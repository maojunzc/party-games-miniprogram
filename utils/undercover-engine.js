// 「谁是卧底」本地演示引擎：4 人局（你 + 3 位脚本朋友），1 名卧底

const WORD_PAIRS = [
  {
    civilian: '牛奶', undercover: '酸奶',
    clues: {
      '牛奶': ['白色的，早餐桌上常见', '几乎每天都会喝到', '和补钙有关系'],
      '酸奶': ['也是白色的，但更稠', '饭后常来一杯', '酸酸甜甜的味道']
    }
  },
  {
    civilian: '老虎', undercover: '狮子',
    clues: {
      '老虎': ['身上有条纹', '森林里的大猫', '额头自带一个“王”字'],
      '狮子': ['脖子周围有一圈毛', '草原上的百兽之王', '叫声特别有气势']
    }
  },
  {
    civilian: '篮球', undercover: '排球',
    clues: {
      '篮球': ['场上五个人一队', '经常要运球', '投篮得分'],
      '排球': ['隔着一张网', '不能用手一直拿着', '经常要垫球和扣球']
    }
  },
  {
    civilian: '咖啡', undercover: '可乐',
    clues: {
      '咖啡': ['经常装在纸杯里', '很多人靠它提神', '有苦味和香气'],
      '可乐': ['冒泡的黑色饮料', '冰镇以后特别爽', '常和炸鸡配在一起']
    }
  },
  {
    civilian: '微信', undercover: 'QQ',
    clues: {
      '微信': ['每天都会打开好几次', '有朋友圈', '可以发语音消息'],
      'QQ': ['企鹅是它的标志', '可以换很多个性头像', '以前常用来挂等级']
    }
  },
  {
    civilian: '西瓜', undercover: '哈密瓜',
    clues: {
      '西瓜': ['夏天最受欢迎的水果', '外皮绿绿的', '切开常常是红瓤'],
      '哈密瓜': ['名字里带着一个地名', '外皮有网纹', '口感很甜很脆']
    }
  }
];

function getPair(index) {
  return WORD_PAIRS[index % WORD_PAIRS.length];
}

function createMatch(players) {
  const pair = WORD_PAIRS[Math.floor(Math.random() * WORD_PAIRS.length)];
  const undercoverSeat = Math.floor(Math.random() * players.length);
  return {
    pair: pair,
    undercoverSeat: undercoverSeat,
    players: players.map(function (p, idx) {
      const isUnder = idx === undercoverSeat;
      return {
        seat: idx,
        id: p.id,
        name: p.name,
        short: p.short || p.name,
        avatarId: p.avatarId || 0,
        isMe: idx === 0,
        role: isUnder ? 'undercover' : 'civilian',
        roleLabel: isUnder ? '卧底' : '平民',
        word: isUnder ? pair.undercover : pair.civilian,
        desc: '',
        votedFor: null
      };
    }),
    votes: [],
    ejectedSeat: null,
    winner: null,
    winnerLabel: ''
  };
}

function submitDescription(match, desc) {
  const text = String(desc || '').trim();
  if (!text) return { ok: false, error: '先写一句描述' };
  if (text.length > 50) return { ok: false, error: '描述最多 50 个字' };
  const me = match.players[0];
  if (text.indexOf(me.word) >= 0) {
    return { ok: false, error: '不能直接说出自己的词语' };
  }
  me.desc = text;
  for (let i = 1; i < match.players.length; i += 1) {
    const p = match.players[i];
    const guesses = (match.pair.clues && match.pair.clues[p.word]) || ['我先保留一下，听听大家怎么说'];
    p.desc = guesses[(p.seat - 1) % guesses.length];
  }
  return { ok: true, match: match };
}

function submitVote(match, targetSeat) {
  const me = match.players[0];
  const target = match.players[targetSeat];
  if (!target || target.seat === 0) return { ok: false, error: '请选择另一位玩家' };
  me.votedFor = targetSeat;

  // 脚本朋友投票：平民大概率投卧底，卧底尽量把票投给平民
  for (let i = 1; i < match.players.length; i += 1) {
    const voter = match.players[i];
    const undercoverSeat = match.undercoverSeat;
    if (voter.role === 'undercover') {
      const civilians = match.players.filter(function (p) { return p.seat !== voter.seat && p.role === 'civilian'; });
      const pick = civilians[Math.floor(Math.random() * civilians.length)];
      voter.votedFor = pick ? pick.seat : 0;
    } else {
      const roll = Math.random();
      if (roll < 0.7) {
        voter.votedFor = undercoverSeat;
      } else {
        const others = match.players.filter(function (p) { return p.seat !== voter.seat; });
        const pick = others[Math.floor(Math.random() * others.length)];
        voter.votedFor = pick ? pick.seat : 0;
      }
    }
  }

  const counts = match.players.map(function (p) { return { seat: p.seat, count: 0 }; });
  match.players.forEach(function (p) {
    const vote = counts.filter(function (c) { return c.seat === p.votedFor; })[0];
    if (vote) vote.count += 1;
  });

  let ejected = counts[0];
  counts.forEach(function (c) {
    if (c.count > ejected.count || (c.count === ejected.count && c.seat < ejected.seat)) ejected = c;
  });

  match.votes = counts;
  match.ejectedSeat = ejected.seat;
  const out = match.players[ejected.seat];
  match.winner = out.role === 'undercover' ? 'civilian' : 'undercover';
  match.winnerLabel = match.winner === 'civilian' ? '平民胜利' : '卧底胜利';
  return { ok: true, match: match };
}

function getVotable(match) {
  return match.players.slice(1);
}

function voteSummary(match) {
  return match.players.map(function (p) {
    const voters = match.players.filter(function (v) { return v.votedFor === p.seat; }).map(function (v) { return v.short; });
    return {
      seat: p.seat,
      name: p.short,
      count: (match.votes.filter(function (c) { return c.seat === p.seat; })[0] || { count: 0 }).count,
      voters: voters,
      votersText: voters.length ? voters.join('、') : '无人投票'
    };
  });
}

module.exports = {
  WORD_PAIRS,
  createMatch,
  submitDescription,
  submitVote,
  getVotable,
  voteSummary
};
