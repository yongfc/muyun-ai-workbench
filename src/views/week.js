/* 周总结：计算器、本周点数、四个基金。点数从可兑换余额划过去，不另造一份。 */
(function (MY) {
  'use strict';

  function weekStart(d) {
    d = d || new Date();
    var day = (d.getDay() + 6) % 7;
    var m = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day);
    return MY.ymd(m);
  }
  function fmtRange(start) {
    var a = new Date(start + 'T00:00:00');
    var b = new Date(a.getTime());
    b.setDate(a.getDate() + 6);
    return (a.getMonth() + 1) + '月' + a.getDate() + '日 – ' + (b.getMonth() + 1) + '月' + b.getDate() + '日';
  }
  function fundName(id) {
    var hit = (MY.YUANLI_FUNDS || []).filter(function (f) { return f.id === id; })[0];
    return hit ? hit.name : id;
  }
  function thisWeekRecord() {
    var week = weekStart(new Date());
    var list = (MY.state && MY.state.weekSummaries) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].week === week) return list[i];
    }
    return null;
  }

  var view = {
    calc: '0',
    acc: null,
    op: null,
    fresh: true,

    render: function () {
      var s = MY.state;
      var week = weekStart(new Date());
      var earned = MY.yuanliWeekEarned ? MY.yuanliWeekEarned(s, week) : 0;
      var rec = thisWeekRecord();
      var saved = !!rec;
      var pointsValue = saved ? (rec.points || 0) : earned;
      var html = '<section class="card week-card">';
      html += '<div class="kicker">周总结记录</div>';
      html += '<h2>这一周 · ' + fmtRange(week) + '</h2>';
      html += '<p class="fine">点数和元力点是同一份。划进基金，是从还没兑换的余额里挪过去，不会再生成一份。</p>';

      html += '<div class="calc" aria-label="计算器">';
      html += '<div class="calc-screen" id="calc-screen">' + MY.esc(view.calc) + '</div>';
      html += '<div class="calc-keys">';
      ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', 'C', '=', '+'].forEach(function (k) {
        html += '<button type="button" data-act="calc-key" data-k="' + k + '">' + k + '</button>';
      });
      html += '</div></div>';

      html += '<label class="week-field">本周记下的点数<input id="weekPoints" type="number" min="0" step="1" value="' + pointsValue + '"' + (saved ? ' disabled' : '') + '></label>';
      html += '<p class="fine">上面这个数按本周每天新得的元力点加出来，可以改。计算器只帮忙算，不写进存档。</p>';
      html += '<div class="fund-grid">';
      (MY.YUANLI_FUNDS || []).forEach(function (f) {
        var bal = (s.funds && s.funds[f.id]) || 0;
        var shown = saved && rec.funds ? (rec.funds[f.id] || 0) : 0;
        html += '<label>' + MY.esc(f.name) + '<small>累计 ' + bal + '</small><input data-fund="' + f.id + '" type="number" min="0" step="1" value="' + shown + '"' + (saved ? ' disabled' : '') + '></label>';
      });
      html += '</div>';
      var leftText = saved
        ? ('这一周还剩 ' + (typeof rec.leftover === 'number' ? rec.leftover : 0) + ' 点没划进基金。')
        : '还没分配。四个基金加起来不能超过本周点数，剩下的留在可兑换余额。';
      html += '<p class="week-left" id="weekLeft">' + leftText + '</p>';
      html += '<p class="fine">现在可兑换余额 ' + (s.yuanliPoints || 0) + ' 点。</p>';
      if (saved) html += '<p class="fine">这周已经记过，不会再扣一次。</p>';
      else html += '<button type="button" class="btn-main" data-act="week-save">家长确认，记入这一周</button>';
      html += '</section>';

      html += '<section class="card"><div class="kicker">基金累计</div><ul class="fund-bal">';
      (MY.YUANLI_FUNDS || []).forEach(function (f) {
        html += '<li><b>' + MY.esc(f.name) + '</b><span>' + ((s.funds && s.funds[f.id]) || 0) + ' 点</span></li>';
      });
      html += '</ul></section>';

      html += '<section class="card"><div class="kicker">每周记录</div>';
      var list = s.weekSummaries || [];
      if (!list.length) html += '<p class="fine">还没有周总结。记下之后会出现在这里。</p>';
      list.forEach(function (w) {
        html += '<article class="week-row"><b>' + fmtRange(w.week) + '</b><span>记下 ' + w.points + ' 点</span>';
        html += '<p>';
        (MY.YUANLI_FUNDS || []).forEach(function (f) {
          var n = w.funds && w.funds[f.id] ? w.funds[f.id] : 0;
          if (n) html += fundName(f.id) + ' ' + n + ' · ';
        });
        html += '没分完 ' + (w.leftover || 0) + '</p></article>';
      });
      html += '</section>';
      return html;
    },

    mount: function () {
      function paintLeft() {
        var box = document.getElementById('weekLeft');
        var points = document.getElementById('weekPoints');
        if (!box || !points) return;
        if (points.disabled) {
          var rec = thisWeekRecord();
          var left = rec && typeof rec.leftover === 'number' ? rec.leftover : 0;
          box.textContent = '这一周还剩 ' + left + ' 点没划进基金。';
          return;
        }
        var total = Math.max(0, Math.floor(+points.value) || 0);
        var used = 0;
        document.querySelectorAll('[data-fund]').forEach(function (input) { used += Math.max(0, Math.floor(+input.value) || 0); });
        var left = total - used;
        box.textContent = left < 0 ? '四个基金多了 ' + (-left) + ' 点，先改小再保存。' : '这一周还剩 ' + left + ' 点没划进基金。';
      }
      var root = document.getElementById('view');
      if (root && !root.dataset.weekBound) {
        root.dataset.weekBound = '1';
        root.addEventListener('input', function () {
          if (document.getElementById('weekLeft')) paintLeft();
        });
      }
      paintLeft();
    }
  };

  function applyOp(a, op, b) {
    if (op === '+') return a + b;
    if (op === '−') return a - b;
    if (op === '×') return a * b;
    if (op === '÷') return b === 0 ? '不能除以 0' : a / b;
    return b;
  }
  function showCalc(text) {
    view.calc = String(text);
    var el = document.getElementById('calc-screen');
    if (el) el.textContent = view.calc;
  }

  view.act = {
    'calc-key': function (el) {
      var k = el.dataset.k;
      if (k === 'C') {
        view.calc = '0';
        view.acc = null;
        view.op = null;
        view.fresh = true;
        showCalc('0');
        return;
      }
      if (k === '+' || k === '−' || k === '×' || k === '÷') {
        var cur = parseFloat(view.calc);
        if (view.op && !view.fresh && view.acc !== null) {
          var mid = applyOp(view.acc, view.op, cur);
          if (typeof mid === 'string') { showCalc(mid); view.acc = null; view.op = null; return; }
          view.acc = mid;
          showCalc(round(mid));
        } else {
          view.acc = cur;
        }
        view.op = k;
        view.fresh = true;
        return;
      }
      if (k === '=') {
        if (!view.op || view.acc === null) return;
        var out = applyOp(view.acc, view.op, parseFloat(view.calc));
        if (typeof out === 'string') { showCalc(out); view.acc = null; view.op = null; return; }
        showCalc(round(out));
        view.acc = null;
        view.op = null;
        view.fresh = true;
        return;
      }
      if (view.fresh || view.calc === '0' || view.calc === '不能除以 0') {
        showCalc(k);
        view.fresh = false;
      } else {
        showCalc(view.calc + k);
      }
    },
    'week-save': function () {
      var pointsEl = document.getElementById('weekPoints');
      var points = pointsEl ? pointsEl.value : 0;
      var split = {};
      document.querySelectorAll('[data-fund]').forEach(function (input) { split[input.getAttribute('data-fund')] = input.value; });
      var res = MY.yuanliSaveWeek(MY.state, weekStart(new Date()), points, split);
      if (!res.ok) { MY.toast(res.reason); return; }
      MY.save();
      MY.toast('这周记下了，划进基金的点已从余额挪走');
      if (MY.ding) MY.ding();
      MY.render();
    }
  };

  function round(n) {
    if (!isFinite(n)) return '算不成';
    var s = String(Math.round(n * 10000) / 10000);
    return s;
  }

  MY.views = MY.views || {};
  MY.views.week = view;
  MY.weekStart = weekStart;
})(window.MY = window.MY || {});
