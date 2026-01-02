// --- CONFIG v28 ---
let data = JSON.parse(localStorage.getItem('charlyRPG_v28')) || {
    xp: 0, lvl: 1, savings: 180, wallet: 50, 
    events: [], transactions: [], weeklyProgress: { w20: false, w30: false, w60: false },
    stats: { str: 0, int: 0, cha: 0, wrk: 0, cre: 0, eco: 0 },
    fixedExpenses: [], // [{name, cost, paid}]
    customHabits: [], // [{name, stat, xp, done}]
    lastLogin: new Date().toDateString()
};

let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();
const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
let selectedDay = null;

function switchTab(tabName) {
    document.querySelectorAll('.view-section').forEach(el => el.style.display = 'none');
    document.querySelectorAll('.view-section').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(el => el.classList.remove('active'));
    if(tabName === 'home') {
        document.getElementById('view-home').style.display = 'block';
        document.querySelectorAll('.nav-btn')[0].classList.add('active');
        renderRadar(); renderHomeEvents(); renderCustomHabits();
    } else if(tabName === 'agenda') {
        document.getElementById('view-agenda').style.display = 'block';
        document.querySelectorAll('.nav-btn')[1].classList.add('active');
        renderCalendar();
    } else {
        document.getElementById('view-finance').style.display = 'block';
        document.querySelectorAll('.nav-btn')[2].classList.add('active');
        renderFinance(); renderFixedExpenses();
    }
    setTimeout(() => { document.querySelector('.view-section[style="display: block;"]').classList.add('active'); }, 10);
}

function render() {
    data.lvl = Math.floor(data.xp / 1000) + 1;
    let currentXP = data.xp % 1000;
    document.getElementById('lvl').innerText = data.lvl;
    document.getElementById('xp-fill').style.width = (currentXP / 10) + "%";
    document.getElementById('savings-display').innerText = `$${data.savings}`;
    let camPercent = Math.min((data.savings / 900) * 100, 100);
    document.getElementById('camera-fill').style.width = camPercent + "%";
    document.getElementById('percent-display').innerText = Math.floor(camPercent) + "%";
    
    updateWeeklyVisuals(); renderRadar(); renderHomeEvents(); renderCustomHabits();
    if(document.getElementById('view-finance').style.display === 'block') { renderFinance(); renderFixedExpenses(); }
    localStorage.setItem('charlyRPG_v28', JSON.stringify(data));
}

// --- CUSTOM HABITS ---
function addCustomHabit() {
    let name = document.getElementById('new-habit-name').value;
    let stat = document.getElementById('new-habit-stat').value;
    let xp = parseInt(document.getElementById('new-habit-xp').value);
    if(name) {
        data.customHabits.push({ name, stat, xp, done: false });
        document.getElementById('new-habit-name').value = "";
        render();
    }
}
function renderCustomHabits() {
    let container = document.getElementById('custom-quests-container');
    container.innerHTML = "";
    if(data.customHabits.length > 0) {
        container.innerHTML = `<h4 class="category-title" style="color:var(--neon-blue)">✨ MIS HÁBITOS EXTRAS</h4>`;
        data.customHabits.forEach((habit, index) => {
            let doneClass = habit.done ? 'completed' : '';
            let icon = "⭐"; 
            if(habit.stat==='str')icon="💪"; if(habit.stat==='int')icon="🧠"; if(habit.stat==='cha')icon="❤️";
            if(habit.stat==='wrk')icon="💼"; if(habit.stat==='cre')icon="🎨"; if(habit.stat==='eco')icon="💰";
            container.innerHTML += `
                <div class="quest-item custom-quest ${doneClass}">
                    <div style="flex-grow:1;display:flex;align-items:center" onclick="completeCustomHabit(${index})">
                        <span class="q-icon">${icon}</span>
                        <div class="q-info"><h4>${habit.name}</h4><span>+${habit.xp} XP / +1 ${habit.stat.toUpperCase()}</span></div>
                    </div>
                    <button class="delete-btn" onclick="deleteCustomHabit(${index})">🗑️</button>
                </div>`;
        });
    }
}
function completeCustomHabit(index) { if(!data.customHabits[index].done) { data.customHabits[index].done = true; addXP(data.customHabits[index].xp, data.customHabits[index].stat, null); } }
function deleteCustomHabit(index) { if(confirm("¿Eliminar?")) { data.customHabits.splice(index, 1); render(); } }

// --- GASTOS FIJOS ---
function addFixedExpense() {
    let name = document.getElementById('new-fixed-name').value; let cost = parseFloat(document.getElementById('new-fixed-cost').value);
    if(name && cost > 0) { data.fixedExpenses.push({ name, cost, paid: false }); document.getElementById('new-fixed-name').value = ""; document.getElementById('new-fixed-cost').value = ""; render(); }
}
function renderFixedExpenses() {
    let list = document.getElementById('fixed-expenses-list'); list.innerHTML = "";
    if(data.fixedExpenses.length === 0) { list.innerHTML = "<p style='color:#666; font-size:0.8rem; text-align:center;'>Sin gastos fijos.</p>"; return; }
    data.fixedExpenses.forEach((item, index) => {
        let paidClass = item.paid ? 'paid' : '';
        let btnHtml = item.paid ? `<span style="color:var(--neon-green); font-size:0.8rem;">✅ Pagado</span>` : `<button class="btn-pay" onclick="payFixedExpense(${index})">PAGAR</button>`;
        list.innerHTML += `<div class="fixed-item ${paidClass}"><div class="fixed-info"><span class="fixed-name">${item.name}</span><span class="fixed-cost">$${item.cost}</span></div><div class="fixed-actions">${btnHtml}<button class="btn-del" onclick="deleteFixedExpense(${index})">🗑️</button></div></div>`;
    });
}
function payFixedExpense(index) {
    let item = data.fixedExpenses[index];
    if(data.wallet >= item.cost) {
        if(confirm(`¿Pagar ${item.name} ($${item.cost})?`)) {
            data.wallet -= item.cost; item.paid = true;
            data.transactions.unshift({ desc: `Fijo: ${item.name}`, amount: item.cost, type: 'expense', category: 'other' });
            data.xp += 10; render();
        }
    } else alert("⚠️ Sin fondos");
}
function deleteFixedExpense(index) { if(confirm("¿Eliminar?")) { data.fixedExpenses.splice(index, 1); render(); } }
function resetMonthlyExpenses() { if(confirm("¿Reset mes?")) { data.fixedExpenses.forEach(e => e.paid = false); render(); } }

// --- FINANZAS (50/20/10) ---
function renderFinance() {
    let income = 0; let expense = 0;
    let cats = { food: 0, transport: 0, invest: 0, other: 0 };
    data.transactions.forEach(t => {
        if(t.type === 'income') income += t.amount;
        else {
            expense += t.amount;
            if(t.category && cats[t.category] !== undefined) cats[t.category] += t.amount;
            else cats.other += t.amount;
        }
    });
    
    document.getElementById('fin-balance').innerText = `$${data.wallet.toFixed(0)}`;
    document.getElementById('health-income').innerText = `+$${income}`;
    document.getElementById('health-expense').innerText = `-$${expense}`;
    let net = income - expense;
    let verdict = document.getElementById('health-verdict');
    if(net < 0) { verdict.innerHTML = "🚨 PELIGRO"; verdict.style.color="red"; }
    else { verdict.innerHTML = "✅ EXCELENTE"; verdict.style.color="var(--neon-green)"; }

    document.getElementById('wb-total').innerText = data.wallet.toFixed(0);
    let w = data.wallet; 
    document.getElementById('wb-save').innerText = `$${(w * 0.50).toFixed(0)}`;
    document.getElementById('wb-fun').innerText = `$${(w * 0.20).toFixed(0)}`;
    document.getElementById('wb-inv').innerText = `$${(w * 0.10).toFixed(0)}`;
    document.getElementById('wb-fix').innerText = `$${(w * 0.20).toFixed(0)}`;

    let pie = document.getElementById('finance-pie');
    if (expense === 0) { pie.style.background = '#333'; } 
    else {
        let pFood = (cats.food / expense) * 100; let pTrans = (cats.transport / expense) * 100;
        let pInvest = (cats.invest / expense) * 100;
        let d1 = (pFood / 100) * 360; let d2 = d1 + ((pTrans / 100) * 360); let d3 = d2 + ((pInvest / 100) * 360);
        pie.style.background = `conic-gradient(#ff9d00 0deg ${d1}deg, #00f7ff ${d1}deg ${d2}deg, #39ff14 ${d2}deg ${d3}deg, #ff0055 ${d3}deg 360deg)`;
    }
    let log = document.getElementById('finance-log'); log.innerHTML = "";
    data.transactions.slice(0,10).forEach(t => {
        let color = t.type==='expense'?'text-red':'text-green'; let s=t.type==='expense'?'-':'+';
        log.innerHTML += `<tr><td>${t.desc}</td><td class="${color}">${s}$${t.amount}</td></tr>`;
    });
}
function calculateSmartBudget() {
    let inc = parseFloat(document.getElementById('smart-income-input').value);
    let box = document.getElementById('smart-budget-result');
    if(inc > 0) {
        box.style.display = 'block';
        document.getElementById('sb-save').innerText = `$${(inc * 0.50).toFixed(2)}`;
        document.getElementById('sb-fun').innerText = `$${(inc * 0.20).toFixed(2)}`;
        document.getElementById('sb-inv').innerText = `$${(inc * 0.10).toFixed(2)}`;
        document.getElementById('sb-fix').innerText = `$${(inc * 0.20).toFixed(2)}`;
    } else { box.style.display = 'none'; }
}
function applySmartIncome() {
    let inc = parseFloat(document.getElementById('smart-income-input').value);
    if(inc > 0) {
        if(confirm(`¿Registrar ingreso de $${inc}?`)) {
            data.wallet += inc; data.xp += Math.floor(inc); data.stats.eco += Math.floor(inc / 5);
            data.transactions.unshift({ desc: 'Ingreso', amount: inc, type: 'income', category: 'income' });
            document.getElementById('smart-income-input').value = "";
            calculateSmartBudget(); render(); alert("✅ Dinero registrado.");
        }
    }
}
function addFinanceTransaction(type) {
    let desc = document.getElementById('fin-desc').value; let amt = parseFloat(document.getElementById('fin-amount').value); let cat = document.getElementById('fin-cat').value;
    if(desc && amt > 0){
        if(type==='income'){ cat='income'; data.wallet+=amt; data.xp+=Math.floor(amt); data.stats.eco+=1; data.transactions.unshift({desc,amount:amt,type,category:cat}); } 
        else { if(cat==='income')cat='other'; if(amt<=data.wallet){data.wallet-=amt; data.transactions.unshift({desc,amount:amt,type,category:cat});} else{alert("Sin fondos");return;} }
        document.getElementById('fin-desc').value=""; document.getElementById('fin-amount').value=""; render();
    }
}

// --- CALENDARIO & UTILS ---
function renderRadar() {
    const labels = ['str', 'int', 'cha', 'wrk', 'cre', 'eco'];
    const maxVal = Math.max(10, ...Object.values(data.stats)) + 5;
    const size = 220; const center = size/2; const radius = 90;
    let points = "";
    labels.forEach((stat, i) => {
        let val = data.stats[stat];
        let angle = (Math.PI*2*i)/6 - (Math.PI/2);
        let r = (val/maxVal)*radius;
        points += `${center + r*Math.cos(angle)},${center + r*Math.sin(angle)} `;
        document.getElementById(`val-${stat}`).innerText = val;
    });
    let gridPoints = ""; for(let i=0; i<6; i++) { let angle=(Math.PI*2*i)/6-(Math.PI/2); gridPoints+=`${center+radius*Math.cos(angle)},${center+radius*Math.sin(angle)} `; }
    const svg = `<svg width="${size}" height="${size}"><polygon points="${gridPoints}" class="radar-grid" /><circle cx="${center}" cy="${center}" r="2" fill="#555" /><polygon points="${points}" class="radar-area" />${labels.map((_, i) => {let angle = (Math.PI*2*i)/6 - (Math.PI/2); let x = center + radius*Math.cos(angle); let y = center + radius*Math.sin(angle); return `<line x1="${center}" y1="${center}" x2="${x}" y2="${y}" stroke="#333" />`;}).join('')}</svg>`;
    document.getElementById('radar-chart-container').innerHTML = svg;
}
function renderCalendar() {
    const grid=document.getElementById('calendar-grid'); const title=document.getElementById('calendar-month-year');
    grid.innerHTML=""; title.innerText=`${monthNames[currentMonth]} ${currentYear}`;
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
    const lastDay = new Date(currentYear, currentMonth + 1, 0).getDate();
    for(let i=0; i<firstDayIndex; i++) grid.innerHTML += `<div class="calendar-day empty"></div>`;
    for(let d=1; d<=lastDay; d++){
        let mm=String(currentMonth+1).padStart(2,'0'); let dd=String(d).padStart(2,'0'); let dateKey=`${currentYear}-${mm}-${dd}`;
        let evts=data.events.filter(e=>e.date===dateKey); let dots=""; evts.forEach(e=>dots+=`<div class="dot ${e.type}"></div>`);
        let today=new Date(); let offset = today.getTimezoneOffset() * 60000; let localISOTime = (new Date(today - offset)).toISOString().slice(0, 10);
        let isToday = (dateKey === localISOTime) ? 'today' : '';
        let isSel = (selectedDay === d) ? 'selected' : '';
        grid.innerHTML+=`<div class="calendar-day ${isToday} ${isSel}" onclick="selectDay(${d})"><span>${d}</span><div class="day-dots">${dots}</div></div>`;
    }
}
function selectDay(d) {
    selectedDay=d; renderCalendar();
    let list=document.getElementById('sel-events-list'); document.getElementById('selected-day-info').style.display='block';
    let mm=String(currentMonth+1).padStart(2,'0'); let dd=String(d).padStart(2,'0'); let dateKey=`${currentYear}-${mm}-${dd}`;
    let evts=data.events.filter(e=>e.date===dateKey); 
    list.innerHTML=evts.length?evts.map(e=>`<div class="day-event-item"><div><span class="day-event-type ${e.type==='social'?'type-social':'type-uni'}">${e.type}</span>${e.desc}</div></div>`).join(''):'<p style="color:#666">Nada.</p>';
}
function changeMonth(dir){ currentMonth+=dir; if(currentMonth<0){currentMonth=11;currentYear--;}else if(currentMonth>11){currentMonth=0;currentYear++;} selectedDay=null; document.getElementById('selected-day-info').style.display='none'; renderCalendar(); }
function addQuickEvent(){ let desc=document.getElementById('quick-evt-desc').value; let date=document.getElementById('quick-evt-date').value; let type=document.getElementById('quick-evt-type').value; if(desc&&date){data.events.push({desc,date,type,done:false}); render(); renderCalendar(); alert('Guardado');} }
function renderHomeEvents() {
    let container = document.getElementById('home-today-events'); container.innerHTML = "";
    let today = new Date(); let offset = today.getTimezoneOffset() * 60000; let localISOTime = (new Date(today - offset)).toISOString().slice(0, 10);
    let todaysEvents = data.events.filter(e => e.date === localISOTime);
    todaysEvents.forEach(evt => {
        let xp = evt.type === 'uni' ? 100 : 50;
        container.innerHTML += `<div class="home-event-alert"><div><span>📅 PARA HOY:</span><div style="font-size:0.9rem">${evt.desc}</div></div><div style="color:var(--neon-gold)">+${xp} XP</div></div>`;
    });
}
function addXP(xp, statType, el) { data.xp+=xp; if(statType&&data.stats[statType]!==undefined)data.stats[statType]+=1; if(el)el.classList.add('completed'); render(); }
function completeWeekly(cash, xp, el) { if(!el.classList.contains('completed')&&confirm(`Ganaste $${cash}?`)) { data.wallet+=cash; data.xp+=xp; data.stats.eco+=(cash/10); data.transactions.unshift({desc:`Freelance`,amount:cash,type:'income',category:'income'}); if(cash===20)data.weeklyProgress.w20=true; if(cash===30)data.weeklyProgress.w30=true; if(cash===60)data.weeklyProgress.w60=true; render(); } }
function updateWeeklyVisuals(){ if(data.weeklyProgress.w20)document.querySelectorAll('.quest-item.weekly')[0].classList.add('completed'); if(data.weeklyProgress.w30)document.querySelectorAll('.quest-item.weekly')[1].classList.add('completed'); if(data.weeklyProgress.w60)document.querySelectorAll('.quest-item.weekly')[2].classList.add('completed'); }
function newWeek(){ if(confirm("Reset Semana?")){data.weeklyProgress={w20:false,w30:false,w60:false}; document.querySelectorAll('.quest-item.weekly').forEach(q=>q.classList.remove('completed')); render();} }
function newDay(){ if(confirm("Reset Día?")){ document.querySelectorAll('.quest-item.daily').forEach(q=>q.classList.remove('completed')); data.customHabits.forEach(h=>h.done=false); render(); } }
function exportSave(){navigator.clipboard.writeText(JSON.stringify(data)).then(()=>alert("Copiado"));}
function importSave(){let c=document.getElementById('import-code').value; if(c){try{data=JSON.parse(c);localStorage.setItem('charlyRPG_v28',JSON.stringify(data));render();alert("Cargado");}catch(e){alert("Error");}}}

// Init
render();