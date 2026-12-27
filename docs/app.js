const $ = id => document.getElementById(id)
const metrics = {
  'NY.GDP.MKTP.KD.ZG': ['Real GDP growth', '%', 'Annual change in GDP at constant prices. Negative values indicate contraction.'],
  'NY.GDP.MKTP.CD': ['GDP', 'current US$', 'Nominal GDP reflects both price changes and exchange rates. Use real GDP growth for volume changes.'],
  'FP.CPI.TOTL.ZG': ['Consumer price inflation', '%', 'Annual change in consumer prices. A lower positive rate means prices still rose.'],
  'SP.DYN.LE00.IN': ['Life expectancy at birth', 'years', 'Expected lifespan if mortality rates at birth remained constant.'],
  'SI.POV.GINI': ['Gini index', 'points', 'Higher scores indicate more inequality. Survey years and income or consumption definitions vary by economy.']
}
const colors = ['#007963','#bf4c18','#4756c0']
const selected = ['AZE','TUR','KAZ']
const {date, years, countries, series} = await fetch('data.json').then(r => {
  if (!r.ok) throw Error(r.status)
  return r.json()
}).catch(error => {
  $('heading').textContent = 'Could not load data. Serve this folder over HTTP and refresh.'
  throw error
})
$('edition').textContent += '   /   ' + Object.keys(countries).length + ' ECONOMIES   /   ' + date
const metric = $('metric'), start = $('start'), end = $('end'), cursor = $('cursor')
for (const [id,[name]] of Object.entries(metrics)) metric.add(new Option(name,id))
for (const year of years) {
  start.add(new Option(year,year))
  end.add(new Option(year,year))
}
start.value = 2000
end.value = cursor.value = 2023
const choices = Object.keys(countries).sort((a,b) => countries[a].localeCompare(countries[b],'en'))
selected.forEach((code,i) => {
  const box = document.createElement('div')
  box.className = 'card'
  box.style.setProperty('--ink',colors[i])
  box.innerHTML = '<select aria-label="Economy '+(i+1)+'"></select><strong></strong><span></span>'
  const menu = box.firstChild
  for (const id of choices) menu.add(new Option(countries[id],id))
  menu.value = code
  menu.onchange = () => { selected[i] = menu.value; render() }
  $('cards').append(box)
})

const value = (id,year) => series[metric.value][id][year-years[0]]
const money = new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2})
function format(v) {
  if (v == null) return '—'
  const unit = metrics[metric.value][1]
  return unit === 'current US$' ? '$'+money.format(v) : v.toFixed(2)+(unit==='%'?'%':'')
}
function rows() {
  return years.filter(y => y >= +start.value && y <= +end.value)
    .map(y => [y,...selected.map(id => value(id,y))])
}

function render() {
  const [name,unit,note] = metrics[metric.value]
  const a = +start.value, b = +end.value
  for (const opt of start.options) opt.disabled = +opt.value >= b
  for (const opt of end.options) opt.disabled = +opt.value <= a
  cursor.min = a
  cursor.max = b
  cursor.value = b
  $('source').href = 'https://data.worldbank.org/indicator/'+metric.value
  $('heading').textContent = name+' · '+unit
  $('period').textContent = a+' – '+b
  $('note').textContent = note
  document.querySelectorAll('.card').forEach((box,i) => {
    const id = selected[i]
    for (const option of box.firstChild.options)
      option.disabled = option.value!==id && selected.includes(option.value)
    const v = value(id,b)
    box.children[1].textContent = format(v)
    box.children[2].textContent = v==null ? 'No data · '+b : b
  })
  const table = $('values')
  table.replaceChildren()
  const head = table.createTHead().insertRow()
  for (const text of ['Year',...selected.map(id=>countries[id])]) {
    const th = document.createElement('th')
    th.textContent = text
    head.append(th)
  }
  const body = table.createTBody()
  for (const row of rows()) {
    const tr = body.insertRow()
    row.forEach((n,i) => tr.insertCell().textContent = i ? format(n) : n)
  }
  draw()
}

function draw() {
  const plot = $('plot')
  const w = plot.clientWidth, h = 290, left = 65, right = w-20
  const a = +start.value, b = +end.value
  const x = year => left+(right-left)*(year-a)/(b-a)
  const data = rows()
  const all = data.flatMap(r=>r.slice(1)).filter(v=>v!=null)
  const bottom = all.length ? Math.min(...all) : 0
  const top = all.length ? Math.max(...all) : 1
  const padding = (top-bottom || 1)*0.08
  const lo = bottom-padding, hi = top+padding
  const y = v => 22+230*(hi-v)/(hi-lo)
  let svg = '<svg role="img" aria-label="Trend chart. Annual values in table below." viewBox="0 0 '+w+' '+h+'">'
  for (let i=0;i<=4;i++) {
    const n = lo+i*(hi-lo)/4
    svg += `<path d="M${left} ${y(n)}H${right}" stroke="#e0e8e4"/><text x="${left-9}" y="${y(n)+4}" text-anchor="end">${money.format(n)}</text>`
  }
  if (lo<0 && hi>0) svg += `<path d="M${left} ${y(0)}H${right}" stroke="#9eada8" stroke-dasharray="4 3"/>`
  const ticks = Math.min(b-a,Math.max(1,Math.floor((right-left)/82)))
  for(let i=0;i<=ticks;i++) {
    const yr = Math.round(a+i*(b-a)/ticks)
    svg += `<text x="${x(yr)}" y="278" text-anchor="middle">${yr}</text>`
  }
  selected.forEach((id,i)=>{
    let prev
    for (const [yr,...values] of data) {
      const current = values[i]
      if (current!=null) {
        if(prev!=null) svg += `<path d="M${x(yr-1)} ${y(prev)}L${x(yr)} ${y(current)}" stroke="${colors[i]}" stroke-width="2.6"/>`
        svg += `<circle cx="${x(yr)}" cy="${y(current)}" r="3" fill="${colors[i]}"/>`
      }
      prev = current
    }
  })
  if (!all.length) svg = `<svg viewBox="0 0 ${w} ${h}"><text x="50%" y="50%" text-anchor="middle">No observations in this period</text>`
  plot.innerHTML = svg+'<path id="guide" stroke="#667b74" stroke-dasharray="3 4"/></svg>'
  function inspect() {
    const yr = +cursor.value
    $('guide').setAttribute('d',all.length ? 'M'+x(yr)+' 12V253' : '')
    $('readout').innerHTML = '<b>'+yr+'</b>'+selected.map((id,i)=>
      `<b style="color:${colors[i]}">${id} &nbsp; ${format(value(id,yr))}</b>`).join('')
  }
  plot.onpointermove = plot.onpointerdown = e => {
    cursor.value = Math.round(a+(e.clientX-plot.getBoundingClientRect().left-left)*(b-a)/(right-left))
    inspect()
  }
  cursor.oninput = inspect
  inspect()
}
$('download').onclick = () => {
  const csv = [['year',...selected],...rows()].map(r=>r.join(',')).join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([csv],{type:'text/csv'}))
  link.download = [metric.value,start.value,end.value].join('-')+'.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
metric.onchange = start.onchange = end.onchange = render
window.addEventListener('resize',draw)
render()
