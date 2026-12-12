(() => {
  const bi = (en, zh) => ({en, zh});
  const people = {
    euler: {
      name: bi('Leonhard Euler','莱昂哈德·欧拉'), eyebrow: bi('STUDIO SCIENTIST','工坊主讲'),
      role: bi('Mathematician','数学家'),
      bio: bi('Euler used graphs to reason about the bridges of Königsberg. In this workshop his pencil follows edges, counting the steps between two pins.','欧拉用图研究柯尼斯堡七桥问题。在这个工坊里，他将铅笔沿着网格边移动，核算两个引脚之间的步数。'),
      source: 'https://mathshistory.st-andrews.ac.uk/Biographies/Euler/'
    },
    brunel: {
      name: bi('I. K. Brunel','伊桑巴德·金德姆·布鲁内尔'), eyebrow: bi('AT THE WORKBENCH','工程工作台'),
      role: bi('Railway engineer','铁路工程师'),
      bio: bi('Brunel was engineer to the Great Western Railway. His workshop uses a railway reservation as an analogy for sharing a chip’s routing corridors.','布鲁内尔担任过英国大西部铁路的工程师。在这里，他用铁路通道的预约来比喻芯片布线资源的共享。'),
      source: 'https://collection.sciencemuseumgroup.org.uk/people/ap265/brunel-isambard-kingdom'
    }
  };
  const poses = [
    ['ask','ask'],['ask','explain'],['observe','confirm'],['explain','confirm'],['ask','confirm'],
    ['explain','observe'],['observe','warn'],['warn','confirm'],['ask','confirm'],['ask','warn'],['explain','confirm']
  ];
  function scene(i,p=0) {
    return {person:i<5?'euler':'brunel', pose:poses[i][p>=.70?1:0]};
  }
  function lab(m,c={}) {
    const person = scene(c.cueIndex ?? m.beat).person;
    const checked = c.challengeResult ?? c.designResult;
    const pose = c.dragging ? 'observe' : typeof checked === 'boolean' ? (checked ? 'confirm':'warn') :
      {start:'ask',turn:'explain',finish:'observe',equal:'confirm',excess:'warn',clear:'confirm',both:'warn',slot:'explain',detour:'ask',solved:'confirm',partial:'ask'}[window.MENTOR.choose(m)];
    return {person,pose};
  }
  window.COURSE_CAST = {people,scene,lab,
    focus:(m,c)=>window.LESSON.focus(m,c), demonstrate:(m,c)=>window.LESSON.demonstrate(m,c)};
})();
