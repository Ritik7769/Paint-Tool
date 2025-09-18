// ====== Basic paint app logic ======
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d', { desynchronized: true });

// UI elements
const sizeEl = document.getElementById('size');
const opacityEl = document.getElementById('opacity');
const colorPicker = document.getElementById('colorPicker');
const swatchesEl = document.getElementById('swatches');
const pencilBtn = document.getElementById('pencilBtn');
const eraserBtn = document.getElementById('eraserBtn');
const fillBtn = document.getElementById('fillBtn');
const undoBtn = document.getElementById('undoBtn');
const clearBtn = document.getElementById('clearBtn');
const saveBtn = document.getElementById('saveBtn');
const fitBtn = document.getElementById('fitBtn');
const hdBtn = document.getElementById('hdBtn');

// State
let drawing = false;
let current = { color: colorPicker.value, size: +sizeEl.value, alpha: +opacityEl.value };
let tool = 'pencil'; 
let lastPos = null;
const history = []; 
const MAX_HISTORY = 25;

// Swatches
const swatches = ['#000000','#ffffff','#ff3b30','#ff9500','#ffcc00','#34c759','#0b5cff','#5856d6','#50e3c2','#8e8e93'];

function makeSwatches(){
  swatches.forEach(c=>{
    const d = document.createElement('div');
    d.className = 'swatch';
    d.style.background = c;
    d.dataset.color = c;
    d.addEventListener('click', ()=>{ selectColor(c); setActiveSwatch(d); });
    swatchesEl.appendChild(d);
  });
  setActiveSwatch(swatchesEl.firstElementChild);
}

function setActiveSwatch(el){
  Array.from(swatchesEl.children).forEach(s=>s.classList.remove('active'));
  if(el) el.classList.add('active');
  selectColor(el?.dataset?.color || swatches[0]);
}

function selectColor(c){ colorPicker.value = c; current.color = c; }

// Resize canvas
function resizeCanvas(w, h){
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.max(320, Math.floor((w || canvas.clientWidth) * ratio));
  canvas.height = Math.max(240, Math.floor((h || canvas.clientHeight) * ratio));
  canvas.style.width = (w || canvas.clientWidth) + 'px';
  canvas.style.height = (h || canvas.clientHeight) + 'px';
  ctx.setTransform(ratio,0,0,ratio,0,0);
  if(history.length === 0){
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0,0,canvas.width/ratio,canvas.height/ratio);
    pushHistory();
  }
}

function fitToParent(){
  const rect = document.getElementById('board').getBoundingClientRect();
  resizeCanvas(rect.width - 8, rect.height - 8);
}

function setHD(){
  resizeCanvas(1920, 1080);
}

// Drawing
function drawLine(x1,y1,x2,y2, opts = {}){
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = opts.alpha ?? current.alpha;
  ctx.strokeStyle = opts.color ?? current.color;
  ctx.lineWidth = opts.size ?? current.size;
  ctx.beginPath();
  ctx.moveTo(x1,y1);
  ctx.lineTo(x2,y2);
  ctx.stroke();
  ctx.restore();
}

// History
function pushHistory(){
  try{
    const data = canvas.toDataURL();
    history.push(data);
    if(history.length > MAX_HISTORY) history.shift();
  }catch(e){ console.warn('History push failed', e); }
}

function undo(){
  if(history.length <= 1) return;
  history.pop();
  const last = history[history.length-1];
  const img = new Image();
  img.onload = ()=>{ ctx.clearRect(0,0,canvas.width,canvas.height); ctx.drawImage(img,0,0); };
  img.src = last;
}

// Events
function getPos(evt){
  const rect = canvas.getBoundingClientRect();
  let clientX, clientY;
  if(evt.touches && evt.touches[0]){ clientX = evt.touches[0].clientX; clientY = evt.touches[0].clientY; }
  else { clientX = evt.clientX; clientY = evt.clientY; }
  return { x: clientX - rect.left, y: clientY - rect.top };
}

function pointerDown(e){
  if(e.pointerType === 'mouse' && e.button !== 0) return;
  e.preventDefault();
  drawing = true;
  lastPos = getPos(e);
  if(tool === 'fill'){
    ctx.save();
    ctx.fillStyle = current.color; ctx.globalAlpha = current.alpha; ctx.fillRect(0,0,canvas.width,canvas.height); ctx.restore();
    pushHistory();
    drawing = false; lastPos = null;
  }
}

function pointerMove(e){
  if(!drawing) return;
  const pos = getPos(e);
  if(tool === 'pencil'){
    drawLine(lastPos.x, lastPos.y, pos.x, pos.y, { color: current.color, size: current.size, alpha: current.alpha });
  } else if(tool === 'eraser'){
    drawLine(lastPos.x, lastPos.y, pos.x, pos.y, { color:'#ffffff', size: current.size, alpha: 1 });
  }
  lastPos = pos;
}

function pointerUp(){
  if(!drawing) return;
  drawing = false;
  lastPos = null;
  pushHistory();
}

// Save
function download(){
  const link = document.createElement('a');
  link.download = 'painting.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
}

// Wire UI
sizeEl.addEventListener('input', ()=>{ current.size = +sizeEl.value; });
opacityEl.addEventListener('input', ()=>{ current.alpha = +opacityEl.value; });
colorPicker.addEventListener('input', ()=>{ current.color = colorPicker.value; setActiveSwatch(null); });

pencilBtn.addEventListener('click', ()=>{ tool='pencil'; pencilBtn.classList.remove('secondary'); eraserBtn.classList.add('secondary'); });
eraserBtn.addEventListener('click', ()=>{ tool='eraser'; eraserBtn.classList.remove('secondary'); pencilBtn.classList.add('secondary'); });
fillBtn.addEventListener('click', ()=>{ tool='fill'; fillBtn.classList.toggle('secondary'); });

undoBtn.addEventListener('click', ()=>{ undo(); });
clearBtn.addEventListener('click', ()=>{ ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,canvas.width,canvas.height); pushHistory(); });
saveBtn.addEventListener('click', ()=>{ download(); });
fitBtn.addEventListener('click', ()=>{ fitToParent(); pushHistory(); });
hdBtn.addEventListener('click', ()=>{ setHD(); pushHistory(); });

// Pointer events
canvas.addEventListener('pointerdown', pointerDown);
window.addEventListener('pointermove', pointerMove);
window.addEventListener('pointerup', pointerUp);

canvas.addEventListener('touchstart', pointerDown, { passive:false });
canvas.addEventListener('touchmove', pointerMove, { passive:false });
canvas.addEventListener('touchend', pointerUp);

// Keyboard
window.addEventListener('keydown', (e)=>{
  if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
});

// Init
window.addEventListener('load', ()=>{
  makeSwatches();
  fitToParent();
});

// Resize observer
new ResizeObserver(()=>{ fitToParent(); }).observe(document.getElementById('board'));

// Prevent scroll on draw
document.body.addEventListener('touchmove', function(e){ if(drawing) e.preventDefault(); }, { passive:false });

// Eraser quick clear
eraserBtn.addEventListener('contextmenu', (e)=>{ e.preventDefault(); ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,canvas.width,canvas.height); pushHistory(); });

// Debug
window.paintApp = { undo, pushHistory, clear: ()=>{ ctx.fillStyle='#ffffff'; ctx.fillRect(0,0,canvas.width,canvas.height); pushHistory(); } };
