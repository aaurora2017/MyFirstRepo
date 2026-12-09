const navButtons = document.querySelectorAll('.nav-item');
const views = document.querySelectorAll('.view');
const pageName = document.getElementById('page-name');
const viewNames = {home:'Home',calculator:'Calculator',paint:'Paint',notepad:'Notepad'};
document.getElementById('today-label').textContent = new Intl.DateTimeFormat(undefined,{weekday:'short',month:'short',day:'numeric'}).format(new Date());
function showView(name){
  views.forEach(view=>view.classList.toggle('active-view',view.id===`${name}-view`));
  navButtons.forEach(button=>button.classList.toggle('active',button.dataset.view===name));
  pageName.textContent=viewNames[name]||'Home';
  if(name==='paint') requestAnimationFrame(resizeCanvas);
  if(name==='notepad') renderNotes();
  window.location.hash=name==='home'?'home':name;
}
navButtons.forEach(button=>button.addEventListener('click',()=>showView(button.dataset.view)));
document.querySelectorAll('[data-open]').forEach(button=>button.addEventListener('click',()=>showView(button.dataset.open)));
window.addEventListener('hashchange',()=>{const name=location.hash.slice(1);if(viewNames[name])showView(name)});
if(viewNames[location.hash.slice(1)])showView(location.hash.slice(1));

// Calculator: use a small state machine rather than evaluating user-provided code.
const calcResult=document.getElementById('calc-result');
const calcExpression=document.getElementById('calc-expression');
let current='0',stored=null,operator=null,replaceCurrent=false,justCalculated=false;
const formatNumber=value=>{if(!Number.isFinite(value))return 'Error';const rounded=Number(value.toPrecision(11));return String(rounded)};
function updateCalc(){calcResult.textContent=current;document.querySelectorAll('.key-op').forEach(button=>button.classList.toggle('active',button.dataset.op===operator));}
function calculate(a,b,op){if(op==='+')return a+b;if(op==='−')return a-b;if(op==='×')return a*b;if(op==='÷')return b===0?NaN:a/b;return b;}
function enterDigit(digit){if(current==='Error'||replaceCurrent||justCalculated){current=digit;replaceCurrent=false;justCalculated=false;calcExpression.textContent='';}else if(current==='0')current=digit;else if(current.replace('-','').length<14)current+=digit;updateCalc();}
function chooseOperator(op){const value=Number(current);if(operator!==null&&!replaceCurrent){const result=calculate(stored,value,operator);current=formatNumber(result);stored=Number(current);calcResult.textContent=current;}else stored=value;operator=op;replaceCurrent=true;justCalculated=false;calcExpression.textContent=`${formatNumber(stored)} ${op}`;updateCalc();}
function equals(){if(operator===null||stored===null)return;const left=stored,right=Number(current),op=operator;const result=formatNumber(calculate(left,right,op));calcExpression.textContent=`${formatNumber(left)} ${op} ${formatNumber(right)} =`;current=result;stored=null;operator=null;replaceCurrent=true;justCalculated=true;updateCalc();}
function calcAction(action){if(action==='clear'){current='0';stored=null;operator=null;replaceCurrent=false;justCalculated=false;calcExpression.textContent='';}else if(action==='decimal'){if(replaceCurrent||justCalculated){current='0.';replaceCurrent=false;justCalculated=false;}else if(!current.includes('.'))current+='.';}else if(action==='sign'){if(current!=='0'&&current!=='Error')current=current.startsWith('-')?current.slice(1):`-${current}`;}else if(action==='percent'){current=formatNumber(Number(current)/100);}else if(action==='equals')equals();updateCalc();}
document.querySelector('.calc-keys').addEventListener('click',event=>{const key=event.target.closest('button');if(!key)return;if(key.dataset.digit!==undefined)enterDigit(key.dataset.digit);else if(key.dataset.op)chooseOperator(key.dataset.op);else if(key.dataset.action)calcAction(key.dataset.action);});
document.addEventListener('keydown',event=>{if(!document.getElementById('calculator-view').classList.contains('active-view'))return;if(/^[0-9]$/.test(event.key)){enterDigit(event.key);event.preventDefault();}else if(event.key==='.')calcAction('decimal');else if(event.key==='Enter'||event.key==='='){equals();event.preventDefault();}else if(event.key==='Backspace'){if(current.length>1)current=current.slice(0,-1);else current='0';updateCalc();}else if(event.key==='Escape')calcAction('clear');else if(['+','-','*','/'].includes(event.key)){chooseOperator(({'+':'+','-':'−','*':'×','/':'÷'})[event.key]);event.preventDefault();}});

// Drawing canvas with high-DPI scaling, pointer support, and local-only export.
const canvas=document.getElementById('paint-canvas'),ctx=canvas.getContext('2d');
const colorInput=document.getElementById('brush-color'),colorSwatch=document.getElementById('color-swatch');
let drawing=false,hasDrawing=false,tool='brush',lastPoint=null;
function resizeCanvas(){const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;const old=document.createElement('canvas');old.width=canvas.width;old.height=canvas.height;if(hasDrawing)old.getContext('2d').drawImage(canvas,0,0);const ratio=window.devicePixelRatio||1;canvas.width=Math.round(rect.width*ratio);canvas.height=Math.round(rect.height*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);ctx.lineCap='round';ctx.lineJoin='round';if(hasDrawing)ctx.drawImage(old,0,0,old.width,old.height,0,0,rect.width,rect.height);}
window.addEventListener('resize',()=>{if(document.getElementById('paint-view').classList.contains('active-view'))resizeCanvas()});
function pointFromEvent(event){const rect=canvas.getBoundingClientRect();return{x:event.clientX-rect.left,y:event.clientY-rect.top};}
canvas.addEventListener('pointerdown',event=>{drawing=true;canvas.setPointerCapture(event.pointerId);lastPoint=pointFromEvent(event);ctx.beginPath();ctx.moveTo(lastPoint.x,lastPoint.y);ctx.lineWidth=Number(document.getElementById('brush-size').value);ctx.strokeStyle=tool==='eraser'?'#ffffff':colorInput.value;ctx.lineTo(lastPoint.x+.01,lastPoint.y+.01);ctx.stroke();hasDrawing=true;document.getElementById('canvas-empty').style.display='none';});
canvas.addEventListener('pointermove',event=>{if(!drawing)return;const point=pointFromEvent(event);ctx.beginPath();ctx.moveTo(lastPoint.x,lastPoint.y);ctx.lineTo(point.x,point.y);ctx.lineWidth=Number(document.getElementById('brush-size').value);ctx.strokeStyle=tool==='eraser'?'#ffffff':colorInput.value;ctx.stroke();lastPoint=point;});
function stopDrawing(){drawing=false;lastPoint=null;}canvas.addEventListener('pointerup',stopDrawing);canvas.addEventListener('pointercancel',stopDrawing);canvas.addEventListener('lostpointercapture',stopDrawing);
function setTool(next){tool=next;document.getElementById('brush-tool').classList.toggle('active',tool==='brush');document.getElementById('eraser-tool').classList.toggle('active',tool==='eraser');canvas.style.cursor=tool==='eraser'?'cell':'crosshair';}
document.getElementById('brush-tool').addEventListener('click',()=>setTool('brush'));document.getElementById('eraser-tool').addEventListener('click',()=>setTool('eraser'));
colorInput.addEventListener('input',()=>{colorSwatch.style.background=colorInput.value;document.querySelectorAll('.swatch').forEach(s=>s.classList.remove('selected'));setTool('brush');});
document.querySelectorAll('.swatch').forEach(swatch=>swatch.addEventListener('click',()=>{colorInput.value=swatch.dataset.color;colorSwatch.style.background=swatch.dataset.color;document.querySelectorAll('.swatch').forEach(s=>s.classList.toggle('selected',s===swatch));setTool('brush');}));
document.getElementById('brush-size').addEventListener('input',event=>document.getElementById('size-value').textContent=event.target.value);
document.getElementById('clear-canvas').addEventListener('click',()=>{ctx.clearRect(0,0,canvas.width,canvas.height);hasDrawing=false;document.getElementById('canvas-empty').style.display='flex';});
document.getElementById('download-drawing').addEventListener('click',()=>{const link=document.createElement('a');link.download='my-drawing.png';link.href=canvas.toDataURL('image/png');link.click();});

// Notes are stored in localStorage and never leave this browser.
const NOTES_KEY='everyday-notes-v1';let notes=loadNotes(),selectedNoteId=null,saveTimer=null;
function loadNotes(){try{const data=JSON.parse(localStorage.getItem(NOTES_KEY)||'[]');return Array.isArray(data)?data:[]}catch{return[]}}
function persistNotes(){try{localStorage.setItem(NOTES_KEY,JSON.stringify(notes));}catch{document.getElementById('save-state').textContent='Storage unavailable';}}
function noteDate(date){if(!date)return'Just now';return new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric'}).format(new Date(date));}
function renderNotes(){const list=document.getElementById('notes-list');list.innerHTML='';document.getElementById('note-count').textContent=notes.length;notes.forEach(note=>{const item=document.createElement('button');item.className=`note-list-item${note.id===selectedNoteId?' selected':''}`;item.type='button';const title=document.createElement('strong');title.textContent=note.title||'Untitled note';const preview=document.createElement('small');preview.textContent=(note.body||'No additional text').replace(/\s+/g,' ').slice(0,35)||'No additional text';item.append(title,preview);item.addEventListener('click',()=>selectNote(note.id));list.append(item);});const empty=notes.length===0;document.getElementById('note-editor').style.display=empty?'none':'flex';document.getElementById('notes-empty').classList.toggle('show',empty);}
function selectNote(id){selectedNoteId=id;const note=notes.find(item=>item.id===id);if(!note)return;document.getElementById('note-title').value=note.title||'';document.getElementById('note-body').value=note.body||'';document.getElementById('note-date').textContent=`Edited ${noteDate(note.updatedAt)}`;document.getElementById('save-state').textContent='Saved';updateWordCount();renderNotes();}
function createNote(){const now=new Date().toISOString();const note={id:crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random()}`,title:'',body:'',createdAt:now,updatedAt:now};notes.unshift(note);persistNotes();selectNote(note.id);document.getElementById('note-title').focus();}
function saveCurrentNote(){const note=notes.find(item=>item.id===selectedNoteId);if(!note)return;note.title=document.getElementById('note-title').value;note.body=document.getElementById('note-body').value;note.updatedAt=new Date().toISOString();persistNotes();document.getElementById('save-state').textContent='Saved';document.getElementById('note-date').textContent=`Edited ${noteDate(note.updatedAt)}`;renderNotes();}
function queueSave(){document.getElementById('save-state').textContent='Saving…';clearTimeout(saveTimer);saveTimer=setTimeout(saveCurrentNote,350);updateWordCount();}
function updateWordCount(){const text=document.getElementById('note-body').value.trim();const count=text?text.split(/\s+/).length:0;document.getElementById('word-count').textContent=`${count} ${count===1?'word':'words'}`;}
document.getElementById('new-note').addEventListener('click',createNote);document.getElementById('empty-new-note').addEventListener('click',createNote);document.getElementById('note-title').addEventListener('input',queueSave);document.getElementById('note-body').addEventListener('input',queueSave);
document.getElementById('delete-note').addEventListener('click',()=>{if(!selectedNoteId)return;notes=notes.filter(note=>note.id!==selectedNoteId);selectedNoteId=notes[0]?.id||null;persistNotes();if(selectedNoteId)selectNote(selectedNoteId);else renderNotes();});
renderNotes();
