(() => {
  const bi = (en, zh) => ({ en, zh });
  const lines = {
    detour: bi('Both corners run into a full edge. Could you use the middle one instead?','两个拐角都碰上了满载的边，要不要试试中间那条竖边？'),
    solved: bi('You found it! Two bends, three steps, zero overflow.','你找到了！两次转弯，依旧三格，溢出归零。'),
    partial: bi('Pick a corner to finish your route. Only complete edges count.','选个拐角，完成走线。只有走完的边才计入长度。'),
    start: bi('Start at A. The two open circles are your corners.','从 A 起笔，两个空心圆都能用作拐角。'),
    turn: bi('Which way first? Pick the bottom right corner, or the top left.','先往哪儿走呢？选右下角，或者左上角。'),
    finish: bi('Lovely first move! Now take it all the way to B.','第一段画好了，接下来把线连到 B。'),
    equal: bi('Nicely done! You’ve connected both pins in just three steps.','漂亮！你只用三格就接通了两个引脚。'),
    excess: bi('Two wires, just one slot. Can you move the bend instead?','两条线争一个名额，试着挪一下拐点吧。'),
    clear: bi('That did it! The first wire stays put, and yours fits too.','成功了！原来的线没动，新路线也没有溢出。'),
    both: bi('Each corner hits a full edge. Try a different sort of path.','两个拐角都会碰上满载的边，换一种走法试试看。'),
    slot: bi('That edge is full, but still legal. What if one more wire comes along?','这条边刚好用满，还没有超额。如果再来一条线呢？'),
  };
  function choose(m) {
    if(m.exercise==='detour')return m.pattern==='HVH'?'solved':'detour';
    if(!m.sketch&&m.base==='none'&&m.coverage<3)return 'partial';
    if (m.exercise === 'draw' || m.sketch) {
      if (m.step < 3) return ['start','turn','finish'][m.step];
    }
    if (m.base === 'both') return 'both';
    const z = window.LESSON.metrics(m);
    if (z.overflow > 0) return 'excess';
    if (m.base !== 'none') return z.length === 3 ? 'clear' : 'slot';
    return 'equal';
  }
  window.MENTOR = { lines, choose };
})();
