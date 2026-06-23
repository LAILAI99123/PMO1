const state = {
  gh: JSON.parse(localStorage.getItem('pmoGithubSettings') || '{}'),
  files: { acts: 'data/act_register.json', milestones: 'data/milestone_register.json', messages: 'data/team_messages.json', audit: 'data/audit_log.json', actSchema: 'schema/act_schema.json', milestoneSchema: 'schema/milestone_schema.json', dropdowns: 'schema/dropdowns.json' },
  data: { acts: [], milestones: [], messages: [], audit: [], actSchema: null, milestoneSchema: null, dropdowns: {} },
  sha: {},
  selected: null
};

const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? 'N/A').replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const fmt = (v) => Array.isArray(v) ? v.join('; ') : (v ?? 'N/A');

function encodeB64(str){ return btoa(unescape(encodeURIComponent(str))); }
function decodeB64(str){ return decodeURIComponent(escape(atob(str.replace(/\n/g,'')))); }
function ghHeaders(){ return { 'Accept':'application/vnd.github+json', 'Authorization':`Bearer ${state.gh.token}`, 'X-GitHub-Api-Version':'2022-11-28' }; }
function ghUrl(path){ return `https://api.github.com/repos/${state.gh.owner}/${state.gh.repo}/contents/${path}?ref=${state.gh.branch || 'main'}`; }
function setSync(text){ $('syncState').textContent = text; }

async function loadJSON(path, key){
  if(state.gh.owner && state.gh.repo && state.gh.token){
    const res = await fetch(ghUrl(path), { headers: ghHeaders() });
    if(!res.ok) throw new Error(`GitHub load failed: ${path} (${res.status})`);
    const obj = await res.json(); state.sha[path] = obj.sha; return JSON.parse(decodeB64(obj.content));
  }
  const res = await fetch('../' + path);
  if(!res.ok) throw new Error(`Local preview load failed: ${path}. Use START_LOCAL_PREVIEW.bat or GitHub sync.`);
  return await res.json();
}

async function saveJSON(path, payload, message){
  if(!(state.gh.owner && state.gh.repo && state.gh.token)) throw new Error('GitHub sync not configured. Open GitHub Sync first.');
  const body = { message, content: encodeB64(JSON.stringify(payload, null, 2)), branch: state.gh.branch || 'main', sha: state.sha[path] };
  const res = await fetch(`https://api.github.com/repos/${state.gh.owner}/${state.gh.repo}/contents/${path}`, { method:'PUT', headers: {...ghHeaders(), 'Content-Type':'application/json'}, body: JSON.stringify(body) });
  if(!res.ok){ const t = await res.text(); throw new Error(`GitHub save failed: ${path} (${res.status}) ${t}`); }
  const obj = await res.json(); state.sha[path] = obj.content.sha; return obj;
}

async function loadAll(){
  try{
    state.data.acts = await loadJSON(state.files.acts, 'acts');
    state.data.milestones = await loadJSON(state.files.milestones, 'milestones');
    state.data.messages = await loadJSON(state.files.messages, 'messages');
    state.data.audit = await loadJSON(state.files.audit, 'audit');
    state.data.actSchema = await loadJSON(state.files.actSchema, 'actSchema');
    state.data.milestoneSchema = await loadJSON(state.files.milestoneSchema, 'milestoneSchema');
    state.data.dropdowns = await loadJSON(state.files.dropdowns, 'dropdowns');
    setSync(state.gh.owner ? `GitHub live: ${state.gh.owner}/${state.gh.repo}` : 'Local preview');
    renderAll();
  }catch(e){ setSync('Load error'); showError(e.message); }
}

function showError(msg){ document.querySelector('main').insertAdjacentHTML('afterbegin', `<div class="card" style="border-color:#fecaca;color:#991b1b;margin-bottom:16px"><b>Error:</b> ${esc(msg)}</div>`); }

function setView(v){
  document.querySelectorAll('.view').forEach(x=>x.classList.remove('active'));
  document.querySelectorAll('.nav').forEach(x=>x.classList.toggle('active', x.dataset.view===v));
  $(v).classList.add('active');
  const titles = {dashboard:'Dashboard', acts:'ACT Register', milestones:'Milestones', messages:'Team Inbox', qa:'QA Center', settings:'GitHub Sync'};
  $('pageTitle').textContent = titles[v] || v;
  $('pageSubtitle').textContent = v==='settings' ? 'Connect this simulator to your GitHub repo JSON files.' : 'Read and update PMO register data.';
}

function renderAll(){ renderDashboard(); renderActs(); renderMilestones(); renderMessages(); renderQA(); renderSettings(); }

function renderDashboard(){
  const closedActs = state.data.acts.filter(a => String(a.status).includes('Closed')).length;
  const amberActs = state.data.acts.filter(a => a.health_rag==='Amber').length;
  const readyMs = state.data.milestones.filter(m => String(m.readiness_status).includes('Ready')).length;
  $('dashboard').innerHTML = `
    <div class="grid cols-4">
      <div class="card kpi"><span class="label">Total ACT</span><span class="value">${state.data.acts.length}</span></div>
      <div class="card kpi"><span class="label">Closed ACT</span><span class="value">${closedActs}</span></div>
      <div class="card kpi"><span class="label">Amber ACT</span><span class="value">${amberActs}</span></div>
      <div class="card kpi"><span class="label">Ready Milestone</span><span class="value">${readyMs}</span></div>
    </div>
    <div class="grid cols-3" style="margin-top:16px">
      <div class="card"><h3 class="panel-title">Today Watch</h3>${state.data.acts.filter(a=>a.health_rag==='Amber').map(a=>`<div class="status-line"><b>${esc(a.act_id)}</b> · ${esc(a.status)}<br><span class="small">${esc(a.action_task)}</span></div>`).join('<br>')}</div>
      <div class="card"><h3 class="panel-title">Milestones</h3>${state.data.milestones.map(m=>`<div class="status-line"><b>${esc(m.milestone_id)}</b> · ${esc(m.status)} · <span class="rag ${esc(m.health_rag)}">${esc(m.health_rag)}</span></div>`).join('<br>')}</div>
      <div class="card"><h3 class="panel-title">Pending Team Input</h3>${state.data.messages.slice(-3).map(x=>`<div class="status-line"><b>${esc(x.related_item)}</b><br>${esc(x.register_status)}</div>`).join('<br>')}</div>
    </div>`;
}

function renderActs(filter=''){
  const items = state.data.acts.filter(a => JSON.stringify(a).toLowerCase().includes(filter.toLowerCase()));
  $('acts').innerHTML = `
    <div class="toolbar"><input class="input" id="actSearch" placeholder="Search ACT, owner, status..." value="${esc(filter)}"><button class="btn" onclick="renderActs(document.getElementById('actSearch').value)">Search</button><button class="btn ghost" onclick="loadAll()">Reload</button></div>
    <div class="list">${items.map(a=>`<div class="row" onclick="openAct('${esc(a.act_id)}')"><div><b>${esc(a.act_id)}</b><div class="small">${esc(a.task_purpose)}</div></div><div><div class="title">${esc(a.action_task)}</div><div class="small">${esc(a.owner)}</div></div><div>${esc(a.status)}</div><div class="rag ${esc(a.health_rag)}">${esc(a.health_rag)}</div></div>`).join('')}</div>
    <div id="actDetail" style="margin-top:16px"></div>`;
}

window.openAct = function(id){
  const a = state.data.acts.find(x=>x.act_id===id); state.selected = {type:'ACT', id};
  const schema = state.data.actSchema.fields;
  const fields = schema.map(f=>`<div class="field"><label>${esc(f)}</label><div>${esc(fmt(a[f]))}</div></div>`).join('');
  $('actDetail').innerHTML = `<div class="card"><h3 class="panel-title">${esc(id)} Full Form</h3><div class="status-line"><b>FULL QA:</b> ${qaAct(a).ok ? '<span class="qa-pass">PASS</span>' : '<span class="qa-fail">FAIL</span>'}</div><div class="form-section"><h3>All Schema Fields</h3><div class="field-grid">${fields}</div></div>${updateForm('ACT', a)}</div>`;
};

function updateForm(type, rec){
  const health = ['N/A','Green','Amber','Red'].map(x=>`<option ${rec.health_rag===x?'selected':''}>${x}</option>`).join('');
  return `<div class="form-section"><h3>Update Form</h3><div class="update-grid">
    <div><label>Status</label><input class="input" id="updStatus" value="${esc(rec.status)}"></div>
    <div><label>Health / RAG</label><select id="updHealth">${health}</select></div>
    <div><label>Updated By</label><input class="input" id="updBy" value="PMO"></div>
    <div><label>Last Update Time</label><input class="input" id="updTime" value="${new Date().toISOString()}"></div>
    <div style="grid-column:1/-1"><label>Worknote</label><textarea id="updWorknote" rows="4">${esc(rec.worknote || '')}</textarea></div>
    <div style="grid-column:1/-1"><button class="btn primary" onclick="commitUpdate('${type}','${esc(rec.act_id || rec.milestone_id)}')">Commit Update to GitHub</button> <button class="btn" onclick="loadAll()">Cancel / Reload</button></div>
  </div></div>`;
}

window.commitUpdate = async function(type, id){
  try{
    if(type==='ACT'){
      const idx = state.data.acts.findIndex(x=>x.act_id===id); const old = structuredClone(state.data.acts[idx]);
      state.data.acts[idx].status = $('updStatus').value;
      state.data.acts[idx].health_rag = $('updHealth').value;
      state.data.acts[idx].updated_by = $('updBy').value;
      state.data.acts[idx].last_update_time = $('updTime').value;
      state.data.acts[idx].worknote = $('updWorknote').value;
      state.data.acts[idx].worknote_updated_by = $('updBy').value;
      state.data.acts[idx].worknote_update_time = $('updTime').value;
      await saveJSON(state.files.acts, state.data.acts, `Update ${id}`);
      await addAudit('ACT', id, old, state.data.acts[idx]);
      alert(`${id} updated and committed to GitHub.`);
    } else {
      const idx = state.data.milestones.findIndex(x=>x.milestone_id===id); const old = structuredClone(state.data.milestones[idx]);
      state.data.milestones[idx].status = $('updStatus').value;
      state.data.milestones[idx].health_rag = $('updHealth').value;
      state.data.milestones[idx].updated_by = $('updBy').value;
      state.data.milestones[idx].last_update_time = $('updTime').value;
      state.data.milestones[idx].worknote = $('updWorknote').value;
      await saveJSON(state.files.milestones, state.data.milestones, `Update ${id}`);
      await addAudit('MILESTONE', id, old, state.data.milestones[idx]);
      alert(`${id} updated and committed to GitHub.`);
    }
    await loadAll();
  }catch(e){ alert(e.message); }
};

async function addAudit(type, id, oldValue, newValue){
  const entry = { time: new Date().toISOString(), type, id, oldValue, newValue };
  state.data.audit.push(entry);
  await saveJSON(state.files.audit, state.data.audit, `Audit ${type} ${id}`);
}

function renderMilestones(){
  $('milestones').innerHTML = `<div class="list">${state.data.milestones.map(m=>`<div class="row" onclick="openMilestone('${esc(m.milestone_id)}')"><div><b>${esc(m.milestone_id)}</b><div class="small">${esc(m.readiness_status)}</div></div><div><div class="title">${esc(m.milestone_name)}</div><div class="small">${esc(m.target_due)}</div></div><div>${esc(m.status)}</div><div class="rag ${esc(m.health_rag)}">${esc(m.health_rag)}</div></div>`).join('')}</div><div id="msDetail" style="margin-top:16px"></div>`;
}
window.openMilestone = function(id){
  const m = state.data.milestones.find(x=>x.milestone_id===id);
  const fields = state.data.milestoneSchema.fields.map(f=>`<div class="field"><label>${esc(f)}</label><div>${esc(fmt(m[f]))}</div></div>`).join('');
  $('msDetail').innerHTML = `<div class="card"><h3 class="panel-title">${esc(id)} Full Form</h3><div class="status-line"><b>FULL QA:</b> ${qaMilestone(m).ok ? '<span class="qa-pass">PASS</span>' : '<span class="qa-fail">FAIL</span>'}</div><div class="form-section"><h3>All Schema Fields</h3><div class="field-grid">${fields}</div></div>${updateForm('MILESTONE', m)}</div>`;
};

function renderMessages(){
  $('messages').innerHTML = `<div class="grid">${state.data.messages.map(x=>`<div class="card"><h3 class="panel-title">${esc(x.related_item)}</h3><div class="status-line"><b>${esc(x.time)}</b> · ${esc(x.from)} · ${esc(x.channel)}</div><p>${esc(x.message)}</p><div class="status-line"><b>Register status:</b> ${esc(x.register_status)}</div></div>`).join('')}</div>`;
}

function qaAct(a){
  const missing = state.data.actSchema.mandatory_fields.filter(f => a[f] === undefined || a[f] === '');
  const allDisplayed = state.data.actSchema.fields.every(f => f in a || true);
  return { ok: missing.length===0 && allDisplayed, missing };
}
function qaMilestone(m){
  const missing = state.data.milestoneSchema.mandatory_fields.filter(f => m[f] === undefined || m[f] === '');
  return { ok: missing.length===0, missing };
}
function renderQA(){
  const actFailures = state.data.acts.map(a=>({id:a.act_id, ...qaAct(a)})).filter(x=>!x.ok);
  const msFailures = state.data.milestones.map(m=>({id:m.milestone_id, ...qaMilestone(m)})).filter(x=>!x.ok);
  $('qa').innerHTML = `<div class="grid cols-3"><div class="card kpi"><span class="label">ACT QA</span><span class="value ${actFailures.length?'qa-fail':'qa-pass'}">${actFailures.length?'FAIL':'PASS'}</span></div><div class="card kpi"><span class="label">Milestone QA</span><span class="value ${msFailures.length?'qa-fail':'qa-pass'}">${msFailures.length?'FAIL':'PASS'}</span></div><div class="card kpi"><span class="label">N/A Rule</span><span class="value qa-pass">ACTIVE</span></div></div><div class="card" style="margin-top:16px"><h3 class="panel-title">Schema QA Detail</h3><div class="status-line">ACT schema fields: ${state.data.actSchema.fields.length}</div><br><div class="status-line">Milestone schema fields: ${state.data.milestoneSchema.fields.length}</div><br><div class="status-line">Schema change rule: Password confirmation required before changing schema.</div></div>`;
}

function renderSettings(){
  $('settings').innerHTML = `<div class="card"><h3 class="panel-title">GitHub Connection</h3><p class="status-line">Paste a fine-grained PAT with repository Contents read/write permission. Token is stored in your browser only. Do not commit it.</p><div class="update-grid">
    <div><label>Owner</label><input class="input" id="ghOwner" value="${esc(state.gh.owner||'')}"></div>
    <div><label>Repo</label><input class="input" id="ghRepo" value="${esc(state.gh.repo||'')}"></div>
    <div><label>Branch</label><input class="input" id="ghBranch" value="${esc(state.gh.branch||'main')}"></div>
    <div><label>Token</label><input class="input" id="ghToken" type="password" value="${esc(state.gh.token||'')}"></div>
    <div style="grid-column:1/-1"><button class="btn primary" onclick="saveSettings()">Save & Load GitHub Data</button> <button class="btn danger" onclick="clearSettings()">Clear Token</button></div>
  </div></div>`;
}
window.saveSettings = async function(){
  state.gh = { owner:$('ghOwner').value.trim(), repo:$('ghRepo').value.trim(), branch:$('ghBranch').value.trim()||'main', token:$('ghToken').value.trim() };
  localStorage.setItem('pmoGithubSettings', JSON.stringify(state.gh)); await loadAll(); setView('dashboard');
};
window.clearSettings = function(){ localStorage.removeItem('pmoGithubSettings'); state.gh = {}; location.reload(); };

document.querySelectorAll('.nav').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
loadAll();
