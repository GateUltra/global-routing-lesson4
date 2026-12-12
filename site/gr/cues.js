(() => {
  const pair = (en, zh) => ({ en, zh });
  const chapters = [
    pair('Two pins, one grid', '两个引脚，一张网格'),
    pair('Price the two elbows', '核对两种拐法'),
    pair('When a corridor fills', '当通道被占满'),
    pair('Move the demand', '把需求挪到另一处'),
    pair('Know the limit', '找出方法的边界')
  ];
  const cue = (id, group, enTitle, zhTitle, enNote, zhNote, en, zh) => ({
    id, chapter: chapters[group], title: pair(enTitle, zhTitle), note: pair(enNote, zhNote), en, zh
  });
  window.LESSON_CUES = [
    cue('map',0,'Which corner would you take?','你会在哪里拐弯？','Follow the same two pins through the lesson.','整节课追踪同一对引脚。',
      'Suppose we’re building a railway between two towns, and we haven’t laid a single track yet. On this chip, our two towns are those little pins, A and B. A global router has to choose which regions of the chip our wire will pass through. Let’s zoom in on the grid. There’s A, down on the left, and B is two squares to the right and one square up. Where would you put the bend? Imagine folding a strip of paper so that one end lands on each pin.',
      '假设我们要修一条铁路，连接两座小镇，眼下连一段铁轨都还没铺。在这块芯片上，两个小镇就相当于眼前这两个小小的引脚，A 和 B。做全局布线，第一件事就是规划这条线要穿过芯片上的哪些区域。来，把网格放大看看。找到左下角的 A，往右两格，再往上一格，就是 B。你会选在哪里拐弯呢？想象你手里有一条纸带，轻轻折一下，让两端刚好落在这两个引脚上。'),
    cue('draw',0,'Draw from A','从 A 出发画线','Choose a first leg, then reach B.','选定第一段，再接到 B。',
      'Let’s keep both pins where they are and give ourselves just one bend. Start at A, pick either corner on the board, and finish at B. Go on, give it a try! If you set off horizontally from A, you’ll travel two squares to the right. Turn upwards, and that’s your third step. Go up first, though, and those same two horizontal steps move to the top of the grid.',
      '好，我们让两个引脚留在原位，你只有一次拐弯的机会。从 A 起笔，在图上选一个拐点，然后把另一端接到 B。现在，轮到你来画了！如果从 A 出发，先沿水平方向走，那就要向右走两格。接着向上一拐，就走完了第三格。可要是先往上走呢，刚才那两格水平走线，就都搬到网格上方了。'),
    cue('edges',1,'Count edges, not dots','沿边计数','Every step crosses one edge of the grid.','相邻两点之间的一段才是一条边。',
      'Follow the little marker as it travels along the lower route. Each time it moves from one dot to the next, we’ve crossed one more grid edge. Two horizontal edges, one vertical edge, and that makes three. So why are there four dots here, when one of them was already under our feet before we moved? The length display tells us how far we’ve travelled, in units of one grid edge.',
      '这次，我们跟着小光点，沿下方的路线再走一次。每从一个圆点走到相邻的圆点，我们就走过了一条网格边。两条水平边，加上一条竖直边，一共三格。那为什么图上总共有四个圆点呢，别忘了，一步都还没走，脚下就已经有一个起点了。请看长度读数，它记录的是实际走过的距离，每条网格边算一个长度单位。'),
    cue('mirror',1,'A second shortest path','另一条最短路','Read H and V in travel order.','从起点按行进顺序读 H 和 V。',
      'Now let’s take a walk round the other side. One step up, two steps across, and there’s that three again! The order in which we leave the source gives these routes their names. Horizontal then vertical is HV, and vertical then horizontal is VH. Let’s lay one sketch over the other and see what happens. Same start, same finish, same length, yet the two routes don’t share a single edge.',
      '换一边走走看，结果会怎么样呢？先向上一格，再向右两格，你看，加起来还是三格！我们给这两种走法起名字，依据就是从起点出发时的方向顺序。先横后竖，叫做 HV，先竖后横，叫做 VH。让我们把这两张草图，叠在一起对照一下。起点一样，终点一样，长度也一样，可是逐条边一对照，你会发现，它们居然连一条边都没有共用。'),
    cue('length',1,'Why three is the floor','为什么三格已经最短','Separate the horizontal and vertical obligations.','分别计算横向与纵向必须走的距离。',
      'Could a clever choice of corner get us to B in just two steps? Look at the horizontal distance first. We have to cross two columns to reach B, and we still have to climb one square. Every step on this grid can do just one of those jobs. So three is the lower bound on our length. Both bends get us there! What else could help us decide which one to keep?',
      '如果把拐点选得再巧一点，能不能只用两步就到 B 呢？我们先只看水平方向的距离。要到 B，至少得往右跨过两格，此外，还得往上走一格。在这张网格上，每一步只能朝一个方向走，没法同时往右、又往上。所以，三格就是这条路线的长度下界。两种拐法都碰到了这个下界！那还要知道什么，才能决定究竟该保留哪条路线呢？'),
    cue('capacity',2,'One slot on each edge','每条边有一个名额','A reservation belongs to an edge.','一份预约对应一条具体的边。',
      'Here’s Brunel’s little twist, a reservation on the bottom right edge. An earlier net has already taken the only slot on that edge. See those two numbers beside it, demand first, then capacity? One over one means it’s full, but we’re still within budget. All the other edges are empty for now. Keep your eye on that edge as our wire comes in, because the corner alone won’t tell you which slot we’ve used.',
      '这时，布鲁内尔加了一个条件，右下方这条边已经被预订了。之前布好的一条网络，已经用掉了这条边唯一的名额。注意旁边这两个读数，前面表示需求，后面表示容量。一比一，意思是刚好用满，依然没有超额。其他的边，目前都还空着。接下来，加入我们的走线时，请盯住这条边，光看拐角，可看不出到底占用了哪个名额。'),
    cue('overload',2,'Read the red edge','读懂标红的边','Measure the excess on the busy corridor.','在忙边上计算超出的需求。',
      'Take the horizontal-first route along the bottom of the grid. We’re asking for a second slot on an edge that’s already full. Watch the badge change from one over one to two over one. Two requests, minus one available slot, gives us one unit of overflow. Now, exactly where did the red mark appear? Just there, on the edge we share. We use the edge next door as well, but that one has room for us.',
      '我们先横走，让这条线经过网格的底边。这么一来，我们又向那条已经满了的边，申请了一个名额。看，旁边的读数，从一比一跳到了二比一。两个需求，减去一个可用名额，多出来的这一份就叫溢出。仔细看，究竟是哪一段变红了？只有两条网络共用的那一小段。紧挨着的另一段，也在我们的路线上，不过那里还有空位，刚好容得下我们。'),
    cue('repair',3,'Reroute the elbow','把拐点换到另一侧','Release the old edges and reserve new ones.','先释放旧边，再登记新边。',
      'Can you clear the overflow without moving either pin or adding a single step? Move the bend from the bottom right to the opposite corner. I’ll leave this repair to you. First we give back our slots on the old route, then we book the three edges of the new one. The earlier net hasn’t moved an inch. Check that badge again, one over one, zero overflow, and still just three steps!',
      '能不能让两个引脚都不动，一格也不多走，同时消除溢出呢？试着把右下角的拐点，移到对面的拐角。这次修复，就交给你了。先释放自己在旧路线占用的三个名额，再给新路线上的三条边各登记一份。之前布好的那条网络，可是一步都没挪。回头看看原先变红的地方，读数又是一比一，溢出归零，我们还是只走了三格！'),
    cue('reverse',3,'Change the reservation','把预约换一处','Reverse the experiment and compare the result.','把条件反过来，观察答案如何变化。',
      'What if the earlier net had booked an edge along the top instead? Leave our vertical-first route in place for a moment. There’s the conflict again, only this time it’s up at the top. Swing the bend back to the bottom right and the conflict disappears. Neither pin has moved, yet the better route is now the other way round. So whenever you compare two routes, take a good look at where the demand already lies.',
      '要是先前那条网络，预订的是上面那条边，又会怎么样呢？先别动，保留刚才先竖后横的走法。冲突又出现了，只不过这一次，变红的是上方那一段。把拐点挪回右下角，冲突马上就消失了。两个引脚的位置从头到尾都没有变化，可更合适的走线顺序恰好反了过来。所以，每次比较两条候选路线时，一定要看一看，现有的需求究竟落在哪些边上。'),
    cue('bound',4,'When both elbows overflow','两种拐法都超额','Check both candidates before promising a repair.','先检查两个候选，再判断能否修复。',
      'Let’s make it harder and reserve one edge at the bottom and one at the top. Try each corner in turn. Either way, we hit a full edge and add one unit of overflow. That takes care of both ways of making a single bend between these pins. But have we ruled out every possible path? What if you’re allowed a second bend? Look at that middle edge, two bends give us a route with three steps and no overflow.',
      '我们再加点难度，这回上面预订一条边，下面也预订一条边。两个拐角，分别试一下。无论走哪一边，都会遇到一条已满的边，溢出都是一。这两个引脚之间，只拐一次弯的两种走法，我们都已经试过了。可这就能断定，所有的路都走不通了吗？要是再给你一次拐弯的机会呢？看看中间那条竖边，只要拐两次弯，依然只用三格，就能让溢出归零。'),
    cue('handoff',4,'Sign the route sheet','交出你的走线记录','Report the pattern, length and overflow together.','同时报告路线类型、长度和溢出。',
      'Let’s go back to that first reservation on the lower edge and prepare our handoff. I’d like you to ask three questions. Which edges have we chosen? How many steps did we take? Have we asked any edge for more slots than it can offer? By going up first we reach B in three steps, with no overflow at all. That’s the corridor plan we hand over to the next stage of routing. Someone still has to choose the exact metal tracks and decide where to change layers. Ready to replay the lesson, practise, or try routing a chip yourself?',
      '最后，回到最初下方那条边已经被预订的情况，准备交接。请先问自己三个问题。我们选了哪几条边？合起来走了几格？有没有哪条边，收到的需求超过了它的容量？先向上走，我们只用三格就到达了 B，而且完全没有溢出。这份通道规划，就是全局布线要交给下一阶段的成果。后面的详细布线，还得挑出具体的金属轨道，并且决定在哪里换层。接下来，想回看这节课，做几道练习，还是亲手挑战一次芯片布线呢？')
  ];
})();
