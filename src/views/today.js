/* 今日：文武课桌。清单在中间，课表在旁边。 */
(function (MY) {
  'use strict';

  var WEEK = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  var sessionHero = null;

  function heroCard() {
    var list = MY.HEROES || [];
    if (!list.length) return '';
    if (!sessionHero) {
      var last = MY.state.lastHeroId || '';
      var pool = list.filter(function (h) { return h.id !== last; });
      if (!pool.length) pool = list;
      sessionHero = pool[Math.floor(Math.random() * pool.length)];
      if (MY.state.lastHeroId !== sessionHero.id) {
        MY.state.lastHeroId = sessionHero.id;
        if (MY.save) MY.save();
      }
    }
    var h = sessionHero;
    return '<section class="hero-card"><img src="' + MY.esc(h.file) + '" alt="' + MY.esc(h.name) + '">' +
      '<div><b>' + MY.esc(h.name) + '</b><p>' + MY.esc(h.quote) + '</p></div></section>';
  }

  function yuanliBox() {
    var s = MY.state;
    var value = MY.yuanliValue ? MY.yuanliValue(s) : 0;
    return '<section class="yl-box" aria-label="元力">' +
      '<div class="yl-total"><b>' + value + '</b><span>元力值</span></div>' +
      '<div class="yl-split"><span>生命 ' + (s.lifeForce || 0) + '</span><span>内驱 ' + (s.driveForce || 0) + '</span><span>学习 ' + (s.learnForce || 0) + '</span><span>知识 ' + (s.knowledgePts || 0) + '</span></div>' +
      '<p class="yl-line">今日新得 ' + (s.yuanliPointsToday || 0) + ' 点 · 可兑换 ' + (s.yuanliPoints || 0) + ' 点，可以换零花或屏幕时间</p>' +
      '</section>';
  }

  function dailyPoem() {
    var doy = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 864e5);
    return MY.POEMS[doy % MY.POEMS.length];
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clockText(now) {
    return pad(now.getHours()) + ':' + pad(now.getMinutes());
  }
  function dateText(now) {
    return WEEK[now.getDay()] + ' ' + (now.getMonth() + 1) + '月' + now.getDate() + '日';
  }
  function reviewDue(now) {
    return now.getDay() === 6 && now.getHours() >= 18;
  }
  function focusLine() {
    var tasks = MY.taskMap();
    var feast = MY.feastList();
    var undone = feast.filter(function (id) { return !tasks[id]; });
    if (undone.length) {
      var t = MY.taskById(undone[0]);
      return t ? '先完成「' + t.name + '」' : '先把进行中的这件事做完';
    }
    var doneN = MY.ALL_TASKS.filter(function (t) { return !!tasks[t.id]; }).length;
    if (!feast.length && !doneN) return '先看看今天要练什么、学什么';
    if (doneN >= MY.ALL_TASKS.length) return '今天清单上的事都做完了';
    return '接着把剩下的做完';
  }
  function nextLabel() {
    var tasks = MY.taskMap();
    var feast = MY.feastList();
    var doneN = MY.ALL_TASKS.filter(function (t) { return !!tasks[t.id]; }).length;
    if (!feast.length && !doneN) return '开始大餐';
    if (doneN >= MY.ALL_TASKS.length) return '今天完成了';
    return '继续';
  }
  function paintLive(now) {
    now = now || new Date();
    var clock = document.getElementById('studio-clock');
    var date = document.getElementById('studio-date');
    if (clock) clock.textContent = clockText(now);
    if (date) date.textContent = dateText(now);
  }

  MY.views = MY.views || {};
  MY.views.today = {
    _clock: null,
    mount: function () {
      var self = this;
      paintLive(new Date());
      if (this._clock) return;
      this._clock = setInterval(function () {
        if (!document.getElementById('studio-clock')) { self.unmount(); return; }
        paintLive(new Date());
      }, 1000);
    },
    unmount: function () {
      if (this._clock) clearInterval(this._clock);
      this._clock = null;
    },
    render: function () {
      var now = new Date();
      var tasks = MY.taskMap();
      var feast = MY.feastList();
      var poem = dailyPoem();
      var gs = MY.gushi.stats();
      var deckPoem = gs.deck && gs.deck.length ? MY.gushi.poem(gs.deck[0]) : poem;
      var classes = MY.todayClasses(now);
      var pet = MY.petById(MY.state.activePet);
      var petLevel = pet ? MY.getPetData(pet.id).level : 1;
      var html = '<div class="studio">';

      html += '<section class="studio-id">';
      html += '<div class="studio-when"><b id="studio-clock">' + clockText(now) + '</b><span id="studio-date">' + dateText(now) + '</span></div>';
      html += '<p class="studio-who">我是陈牧橒，人生设计师。</p>';
      html += '<p class="studio-focus">' + MY.esc(focusLine()) + '</p>';
      html += '<div class="studio-stats"><span><b>' + MY.coins() + '</b>阳光</span><span><b>' + (MY.state.streak || 1) + '</b>天连续</span></div>';
      html += yuanliBox();
      html += heroCard();
      html += '</section>';

      html += '<section class="wall" aria-label="今天的练习和功课">';
      MY.ALL_TASKS.forEach(function (t) {
        var done = !!tasks[t.id];
        var doing = !done && feast.indexOf(t.id) >= 0;
        var cls = done ? 'done' : (doing ? 'doing' : 'todo');
        var label = done ? '已完成' : (doing ? '进行中' : '还没做');
        html += '<div class="work ' + cls + '"><b>' + MY.esc(t.name) + '</b><small>' + label + '</small></div>';
      });
      html += '</section>';

      html += '<aside class="studio-side">';
      html += '<section class="side-card schedule">';
      html += '<div class="kicker">' + WEEK[classes.day] + (classes.className ? ' · ' + MY.esc(classes.className) : '') + '</div>';
      if (!classes.inSchool) {
        html += '<p class="side-empty">今天没有校内课。</p>';
      } else {
        classes.list.forEach(function (row) {
          html += '<div class="period"><b>第' + row.n + '节</b><span>' + MY.esc(row.subject) + '</span></div>';
        });
      }
      if (classes.note) html += '<p class="schedule-note">' + MY.esc(classes.note) + '</p>';
      html += '</section>';
      html += '<section class="side-card mini">';
      html += '<p><b>晨读</b> ' + (gs.todayDone ? '今天已复习' : '今天先背《' + MY.esc(deckPoem ? deckPoem.title : '') + '》') + '</p>';
      html += '<p class="poem-bit">' + MY.esc(poem.lines[0] || '') + ' <span>—— ' + MY.esc(poem.title) + '</span></p>';
      html += '<p class="pet-bit">' + (pet ? MY.petSVG(pet.id, petLevel) : MY.petSVG('panda', 1));
      html += '<span>' + (pet ? MY.esc(pet.name) + ' 在旁边' : '还没选小伙伴') + '</span></p>';
      html += '</section>';
      if (reviewDue(now)) {
        html += '<section class="side-card review"><p>周六复盘到点了</p><button type="button" class="text-btn" data-act="open-review">去签字</button></section>';
      }
      html += '<button type="button" class="btn-main studio-go" data-act="open-feast">' + nextLabel() + '</button>';
      html += '<button type="button" class="board-parent" data-go="parent">家长看看</button>';
      html += '</aside></div>';
      return html;
    },
    act: {
      'open-feast': function () {
        MY.views.feast.step = 'menu';
        MY.go('feast');
      },
      'open-review': function () {
        if (MY.views.mainline) MY.views.mainline.tab = 'review';
        MY.go('mainline');
      }
    }
  };
})(window.MY = window.MY || {});
