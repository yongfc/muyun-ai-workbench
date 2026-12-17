/* 元力点（可兑换）和元力值（展示分数）分开。兑换只扣点。
   迪诺是现有任务名，计入校外作业基础 1。 */
(function (MY) {
  'use strict';

  var BASE = {
    homework: 3,
    baji: 1, zaodu: 1, wandu: 1, teacher: 1,
    reading: 1, thinking: 1, dino: 1, oral: 1,
    baicixuan: 1, dictation: 1, handwriting: 1, reading2: 1
  };
  var ATTR = {
    homework: 'learn',
    baji: 'life', zaodu: 'life', wandu: 'life',
    reading: 'learn', thinking: 'learn', dino: 'learn',
    dictation: 'learn', handwriting: 'learn', reading2: 'learn',
    oral: 'knowledge', baicixuan: 'knowledge',
    teacher: 'drive'
  };
  var KIND = {
    homework: 'school',
    reading: 'outside', thinking: 'outside', dino: 'outside', oral: 'outside',
    baicixuan: 'outside', dictation: 'outside', handwriting: 'outside', reading2: 'outside',
    baji: 'other', zaodu: 'other', wandu: 'other', teacher: 'other'
  };
  var FIELD = { life: 'lifeForce', drive: 'driveForce', learn: 'learnForce', knowledge: 'knowledgePts' };
  var FUNDS = ['boxing', 'study', 'pocket', 'pet'];

  function num(v) { return (typeof v === 'number' && isFinite(v)) ? v : 0; }
  function obj(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }

  MY.yuanliEnsure = function (s) {
    if (!s || typeof s !== 'object') return false;
    var dirty = false;
    function setNum(k) { if (typeof s[k] !== 'number' || !isFinite(s[k])) { s[k] = 0; dirty = true; } }
    ['lifeForce', 'driveForce', 'learnForce', 'knowledgePts', 'yuanliPoints', 'yuanliPointsToday', 'videoClipsToday'].forEach(setNum);
    ['taskQuality', 'taskEarnType', 'taskAttr', 'yuanliByDay'].forEach(function (k) {
      if (!obj(s[k]) || s[k] !== obj(s[k])) { /* keep */ }
      if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) { s[k] = {}; dirty = true; }
    });
    if (!Array.isArray(s.yuanliLedger)) { s.yuanliLedger = []; dirty = true; }
    if (!Array.isArray(s.weekSummaries)) { s.weekSummaries = []; dirty = true; }
    if (!s.funds || typeof s.funds !== 'object' || Array.isArray(s.funds)) {
      s.funds = { boxing: 0, study: 0, pocket: 0, pet: 0 };
      dirty = true;
    } else {
      FUNDS.forEach(function (k) {
        if (typeof s.funds[k] !== 'number' || !isFinite(s.funds[k])) { s.funds[k] = 0; dirty = true; }
      });
    }
    if (typeof s.lastHeroId !== 'string') { s.lastHeroId = ''; dirty = true; }
    return dirty;
  };

  MY.yuanliValue = function (s) {
    s = s || {};
    return 1000 * num(s.lifeForce) + 100 * num(s.driveForce) + 10 * num(s.learnForce) + num(s.knowledgePts);
  };

  function pushLedger(s, entry) {
    if (!Array.isArray(s.yuanliLedger)) s.yuanliLedger = [];
    entry.id = entry.id || ('yl' + Date.now() + Math.floor(Math.random() * 1000));
    entry.date = entry.date || (MY.ymd ? MY.ymd(new Date()) : '');
    s.yuanliLedger.unshift(entry);
    if (s.yuanliLedger.length > 80) s.yuanliLedger.pop();
  }

  function addDay(s, points) {
    var day = MY.ymd ? MY.ymd(new Date()) : '';
    if (!s.yuanliByDay || typeof s.yuanliByDay !== 'object') s.yuanliByDay = {};
    if (day) s.yuanliByDay[day] = num(s.yuanliByDay[day]) + points;
  }

  MY.yuanliApplyTask = function (s, id, quality) {
    MY.yuanliEnsure(s);
    if (!ATTR[id] || !BASE[id] && BASE[id] !== 0) {
      if (!BASE.hasOwnProperty(id)) return null;
    }
    quality = quality === 2 || quality === 3 ? quality : 1;
    var base = BASE[id];
    var points = base * quality;
    var field = FIELD[ATTR[id]];
    s[field] = num(s[field]) + 1;
    if (quality === 2) s.driveForce = num(s.driveForce) + 1;
    if (quality === 3) s.driveForce = num(s.driveForce) + 2;
    s.yuanliPoints = num(s.yuanliPoints) + points;
    s.yuanliPointsToday = num(s.yuanliPointsToday) + points;
    s.taskQuality[id] = quality;
    s.taskEarnType[id] = KIND[id] || 'other';
    s.taskAttr[id] = ATTR[id];
    addDay(s, points);
    pushLedger(s, { type: 'task', task: id, quality: quality, points: points, attr: ATTR[id] });
    return { points: points, quality: quality, attr: ATTR[id] };
  };

  MY.yuanliSetVideos = function (s, n) {
    MY.yuanliEnsure(s);
    n = Math.max(0, Math.floor(Number(n)) || 0);
    var prev = num(s.videoClipsToday);
    var delta = n - prev;
    if (delta < 0 && -delta > num(s.yuanliPoints)) {
      return { ok: false, reason: '这些点已经划进基金或兑掉了，不能再减视频条数' };
    }
    s.videoClipsToday = n;
    s.yuanliPoints = num(s.yuanliPoints) + delta;
    s.yuanliPointsToday = num(s.yuanliPointsToday) + delta;
    addDay(s, delta);
    pushLedger(s, { type: 'video', points: delta, clips: n, note: '今天剪了 ' + n + ' 条视频' });
    return { ok: true, delta: delta };
  };

  MY.yuanliWeekEarned = function (s, weekStart) {
    s = s || {};
    var map = s.yuanliByDay || {};
    if (!weekStart) return 0;
    var start = new Date(weekStart + 'T00:00:00');
    var sum = 0;
    for (var i = 0; i < 7; i++) {
      var d = new Date(start.getTime());
      d.setDate(start.getDate() + i);
      var key = MY.ymd ? MY.ymd(d) : '';
      sum += num(map[key]);
    }
    return sum;
  };

  MY.yuanliSaveWeek = function (s, week, points, split) {
    MY.yuanliEnsure(s);
    if (!week) return { ok: false, reason: '缺了这一周的日期' };
    if (s.weekSummaries.some(function (w) { return w.week === week; })) {
      return { ok: false, reason: '这周已经记过，不会再扣一次' };
    }
    points = Math.max(0, Math.floor(Number(points)) || 0);
    var alloc = {};
    var moved = 0;
    FUNDS.forEach(function (k) {
      alloc[k] = Math.max(0, Math.floor(Number(split && split[k])) || 0);
      moved += alloc[k];
    });
    if (moved > points) return { ok: false, reason: '四个基金加起来不能超过本周记下的点数' };
    if (moved > num(s.yuanliPoints)) return { ok: false, reason: '未分配的元力点不够，不能凭空多划' };
    s.yuanliPoints = num(s.yuanliPoints) - moved;
    FUNDS.forEach(function (k) { s.funds[k] = num(s.funds[k]) + alloc[k]; });
    var rec = {
      week: week,
      date: MY.ymd ? MY.ymd(new Date()) : '',
      points: points,
      funds: alloc,
      leftover: points - moved,
      moved: moved
    };
    s.weekSummaries.unshift(rec);
    pushLedger(s, { type: 'fund', points: moved, week: week, funds: alloc, note: '周总结划入基金' });
    return { ok: true, record: rec };
  };

  MY.yuanliRedeem = function (s, points, kind, fromFund) {
    MY.yuanliEnsure(s);
    points = Math.floor(Number(points)) || 0;
    if (points <= 0) return { ok: false, reason: '先写要换的点数' };
    if (kind !== 'cash' && kind !== 'time') return { ok: false, reason: '选零花或屏幕时间' };
    if (fromFund) {
      if (FUNDS.indexOf(fromFund) < 0) return { ok: false, reason: '没有这个基金' };
      if (num(s.funds[fromFund]) < points) return { ok: false, reason: '这个基金不够' };
      s.funds[fromFund] = num(s.funds[fromFund]) - points;
    } else {
      if (num(s.yuanliPoints) < points) return { ok: false, reason: '可兑换余额不够' };
      s.yuanliPoints = num(s.yuanliPoints) - points;
    }
    pushLedger(s, {
      type: 'redeem',
      kind: kind,
      points: points,
      fund: fromFund || '',
      note: kind === 'cash' ? '家长确认换成零花' : '家长确认换成屏幕时间'
    });
    return { ok: true };
  };

  MY.YUANLI_FUNDS = [
    { id: 'boxing', name: '学拳基金' },
    { id: 'study', name: '学习基金' },
    { id: 'pocket', name: '零花钱' },
    { id: 'pet', name: '宠物基金' }
  ];
})(typeof window !== 'undefined' ? (window.MY = window.MY || {}) : {});
