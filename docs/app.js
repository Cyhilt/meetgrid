'use strict';
const el = id => document.getElementById(id);
const make = (tag, text = '') => {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
};
function button(label, text, run) {
  const b = make('button', text);
  b.setAttribute('aria-label', label);
  b.title = label;
  b.onclick = run;
  return b;
}
const person = (name, required=false, indices=[]) => ({
  name, required, free:Array.from({length:slots}, (_,i) => indices.includes(i))
});
let group = [], expanded = false;
function sample() {
  group = [person('小林',true,[1,2,3,10,11,12,13,20,21]),
           person('阿禾',true,[2,3,4,10,11,12,13,19,20]),
           person('七月',false,[2,3,9,10,11,12,20,21]),
           person('麦子',false,[3,4,10,11,13,19,20,21])];
  el('duration').value='60';
  draw();
}

function draw() {
  const grid = el('grid');
  grid.replaceChildren();
  grid.style.minWidth = 62 + 84*group.length + 'px';
  const header = grid.createTHead().insertRow();
  header.append(make('th','开始'));
  for (const member of group) {
    const cell = make('th');
    const name = make('div',member.name);
    name.title = member.name;
    const star = button('切换必到 '+member.name, member.required?'★':'☆', () => {
      member.required = !member.required;
      star.textContent = member.required?'★':'☆';
      star.setAttribute('aria-pressed', member.required);
      refresh();
    });
    star.setAttribute('aria-pressed', member.required);
    const remove = button('移除 '+member.name,'×',()=>{
      group = group.filter(p => p !== member);
      draw();
    });
    cell.append(name, star, remove);
    header.append(cell);
  }
  const body = grid.createTBody();
  for (let i=0; i<slots && group.length; i++) {
    const row = body.insertRow();
    row.append(make('th',clock(i)));
    for (const member of group) {
      const slot = button(member.name+' '+clock(i)+' 至 '+clock(i+1),'',()=>{
        member.free[i] = !member.free[i];
        sync();
        refresh();
      });
      function sync() {
        slot.setAttribute('aria-pressed', member.free[i]);
        slot.textContent = member.free[i] ? '✓' : '';
      }
      sync();
      row.insertCell().append(slot);
    }
  }
  el('status').textContent = group.length+' / 8 位成员　·　点击姓名下的 × 移除';
  refresh();
}
function save(option) {
  if (!el('day').reportValidity()) return;
  const file = new Blob([calendar(el('day').value,option)], {type:'text/calendar;charset=utf-8'});
  const a = make('a');
  a.href = URL.createObjectURL(file);
  a.download = 'meetgrid-'+el('day').value+'.ics';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href), 1000);
}
function refresh() {
  expanded = false;
  results();
}
function results() {
  const list = el('results');
  list.replaceChildren();
  const options = rank(group, Number(el('duration').value));
  el('total').textContent = options.length+' 个可选';
  el('hint').textContent = options.length ? '首选 '+clock(options[0].start)+' – '+clock(options[0].end)+'　'+options[0].available.length+'/'+group.length+' 人可参加' : '暂无合适时段';
  el('more').hidden = options.length <= 3;
  el('more').textContent = expanded?'收起':'查看全部时段';
  if (!options.length) {
    list.append(make('p', !group.length?'先添加成员。':'暂无符合条件的连续空档。请补充空闲时间、缩短会议或调整必到成员。'));
    return;
  }
  for (const [i,o] of options.slice(0, expanded ? options.length : 3).entries()) {
    const item = make('article');
    const range = clock(o.start)+' – '+clock(o.end);
    const names = a => a.map(p=>p.name).join('、');
    const exportButton = button('导出 '+range+' 日历','导出日历 ↓',()=>save(o));
    if (!i) exportButton.className = 'primary';
    item.append(make('b',range),make('p',o.available.length+'/'+group.length+' 人可参加　'+names(o.available)),
      make('p',o.missing.length?'冲突或未填写　'+names(o.missing):'全员可参加'), exportButton);
    list.append(item);
  }
}
el('add').onsubmit = e => {
  e.preventDefault();
  const name = el('name').value.trim();
  if (!name || group.some(p=>p.name===name) || group.length>=8) {
    el('status').textContent = '请填写不重复的昵称，每组最多 8 人。';
    return;
  }
  group.push(person(name));
  el('name').value = '';
  draw();
  el('grid').parentElement.scrollLeft = el('grid').scrollWidth;
};
el('clear').onclick = () => {
  group.forEach(p=>p.free.fill(false));
  draw();
};
el('sample').onclick = sample;
el('more').onclick = () => { expanded=!expanded; results(); };
el('duration').onchange = refresh;
// Start on the next calendar day in China, regardless of the browser's timezone.
el('day').value = new Date(Date.now()+32*3600000).toISOString().slice(0,10);
sample();
