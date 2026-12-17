/* 四年级16班班级课程表。照片只有节次，没有上下课钟点。
   周二第 3、4 节印的是「地方课程(单)信息技术(双)」，单双周都保留，不猜这一周是单还是双。 */
(function (MY) {
  'use strict';

  var TUE34 = '地方课程(单)信息技术(双)';

  MY.TIMETABLE = {
    placeholder: false,
    note: '',
    className: '四年级16班',
    week: {
      1: ['语文', '数学', '科学', '劳动', '道德与法治', '体育与健康', '班团队活动'],
      2: ['数学', '语文', TUE34, TUE34, '体育与健康', '科学', '整本书共读'],
      3: ['语文', '数学', '语文（习作）', '语文（习作）', '英语', '校本', '校本'],
      4: ['语文', '数学', '英语', '体育与健康', '综合实践活动', '音乐', '大课间活动'],
      5: ['数学', '语文', '道德与法治', '音乐', '美术', '美术', '大课间活动']
    }
  };

  MY.todayClasses = function (now) {
    now = now || new Date();
    var day = now.getDay();
    var subjects = MY.TIMETABLE.week[day] || null;
    var list = (subjects || []).map(function (subject, i) {
      return { n: i + 1, subject: subject };
    });
    return {
      day: day,
      inSchool: !!subjects,
      list: list,
      note: '',
      className: MY.TIMETABLE.className || ''
    };
  };
})(window.MY = window.MY || {});
