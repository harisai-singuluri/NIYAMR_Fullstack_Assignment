const backend = 'http://localhost:4300';

document.getElementById('check').addEventListener('click', async () => {
  const fileInput = document.getElementById('pdf');
  if(!fileInput.files.length){ alert('Please choose a PDF'); return; }
  const r1 = document.getElementById('r1').value || '';
  const r2 = document.getElementById('r2').value || '';
  const r3 = document.getElementById('r3').value || '';
  const rules = [r1, r2, r3].filter(x=>x.trim());
  if(rules.length < 1){ alert('Enter at least one rule'); return; }

  const status = document.getElementById('status'); status.innerText = 'Uploading PDF...';
  const fd = new FormData();
  fd.append('pdf', fileInput.files[0]);

  // 1) upload to /upload to extract text
  try{
    const up = await fetch(backend + '/upload', { method: 'POST', body: fd });
    const j = await up.json();
    if(j.error){ throw new Error(j.error); }
    status.innerText = 'Checking rules...';
    const checkResp = await fetch(backend + '/check', {
      method: 'POST',
      headers: { 'Content-Type':'application/json' },
      body: JSON.stringify({ text: j.text, rules })
    });
    const out = await checkResp.json();
    if(out.error) throw new Error(out.error);
    status.innerText = 'Done';
    const table = document.getElementById('results');
    table.classList.remove('hidden');
    const tbody = table.querySelector('tbody'); tbody.innerHTML = '';
    for(const r of out.results){
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${escapeHtml(r.rule)}</td><td>${escapeHtml(r.status)}</td><td>${escapeHtml(r.evidence)}</td><td>${escapeHtml(r.reasoning)}</td><td>${escapeHtml(String(r.confidence))}</td>`;
      tbody.appendChild(tr);
    }
  }catch(e){
    status.innerText = 'Error: ' + e.message;
    console.error(e);
  }
});

function escapeHtml(s){ return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }