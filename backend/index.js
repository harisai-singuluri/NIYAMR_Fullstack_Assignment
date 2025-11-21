// Simple Express backend for NIYAMR assignment
// - Accepts PDF file upload
// - Extracts text using pdf-parse
// - For each rule, either queries OpenAI (if OPENAI_API_KEY) or uses a local heuristic fallback
//
// To run:
// 1) cd backend
// 2) npm install
// 3) export OPENAI_API_KEY="sk-..." || (on Windows use set)
// 4) npm start
//
const express = require('express');
const multer = require('multer');
const pdf = require('pdf-parse');
const fs = require('fs');
const fetch = require('node-fetch');
const cors = require('cors');

const upload = multer({ dest: 'uploads/' });
const app = express();
app.use(cors());
app.use(express.json());

const OPENAI_KEY = process.env.OPENAI_API_KEY || null;
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini'; // change as needed

function cleanup(filePath){
  try{ fs.unlinkSync(filePath); }catch(e){}
}

app.post('/upload', upload.single('pdf'), async (req, res) => {
  if(!req.file) return res.status(400).json({ error: 'No file' });
  const dataBuffer = fs.readFileSync(req.file.path);
  try{
    const data = await pdf(dataBuffer);
    // return the raw text (and page texts if needed)
    res.json({ text: data.text });
  }catch(e){
    res.status(500).json({ error: e.message });
  }finally{
    cleanup(req.file.path);
  }
});

// helper: simple sentence splitter
function sentencesFrom(text){
  return text.split(/(?<=[.?!\n])\s+/).map(s => s.trim()).filter(Boolean);
}

// Heuristic fallback to check a rule against text (if no OpenAI key provided)
function heuristicCheck(rule, fullText){
  const sents = sentencesFrom(fullText);
  const r = rule.toLowerCase();
  let evidence = null;
  let status = 'fail';
  let confidence = 50;
  // simple patterns
  if(r.includes('date') || r.match(/\\b(date|published|published on|\\d{4})\\b/)){
    // look for year or date-like patterns
    for(const s of sents){
      if(s.match(/\\b(\\d{1,2}[\\/\\-]\\d{1,2}[\\/\\-]\\d{2,4}|\\d{4}|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\\b/i)){
        evidence = s;
        status = 'pass';
        confidence = 75; break;
      }
    }
  } else if(r.includes('purpose')){
    for(const s of sents){
      if(s.toLowerCase().includes('purpose') || s.toLowerCase().startsWith('purpose:')){
        evidence = s; status='pass'; confidence=78; break;
      }
    }
  } else if(r.includes('define') || r.includes('term')){
    for(const s of sents){
      if(s.toLowerCase().match(/(defined as|means|refers to|definition|is defined)/)){
        evidence = s; status='pass'; confidence=72; break;
      }
    }
  } else if(r.includes('responsible')){
    for(const s of sents){
      if(s.toLowerCase().match(/(responsible|owner|accountable|who will|who is)/)){
        evidence = s; status='pass'; confidence=70; break;
      }
    }
  } else if(r.includes('requirement') || r.includes('requirements') || r.includes('list')){
    for(const s of sents){
      if(s.toLowerCase().match(/(requirement|requirements|must have|shall|should)/)){
        evidence = s; status='pass'; confidence=68; break;
      }
    }
  } else {
    // generic: check if any word from rule appears
    const words = r.split(/\W+/).filter(Boolean).slice(0,8);
    for(const s of sents){
      let matches = 0;
      for(const w of words){ if(s.toLowerCase().includes(w)) matches++; }
      if(matches >= Math.min(2, words.length)){
        evidence = s; status='pass'; confidence=60; break;
      }
    }
  }
  if(!evidence) evidence = 'No matching sentence found.';
  return { rule, status, evidence, reasoning: `Heuristic check for rule: "${rule}"`, confidence };
}

async function openaiCheck(rule, fullText){
  // Use OpenAI Chat Completions (HTTP API). This is a minimal example using fetch.
  const system = "You are a helpful assistant that inspects a document and checks whether it satisfies the user's rule. Answer JSON with fields: status (pass/fail), evidence (one sentence with page if available), reasoning (short), confidence (0-100).";
  const prompt = `Document text:\n${fullText}\n\nRule: ${rule}\n\nRespond with a JSON object exactly with keys: status, evidence, reasoning, confidence. status must be 'pass' or 'fail'. confidence must be 0-100 integer. Keep evidence to one sentence.`;
  const url = "https://api.openai.com/v1/chat/completions";
  const body = {
    model: OPENAI_MODEL,
    messages: [
      { role: "system", content: system },
      { role: "user", content: prompt }
    ],
    max_tokens: 200,
    temperature: 0
  };
  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type':'application/json',
      'Authorization': `Bearer ${OPENAI_KEY}`
    },
    body: JSON.stringify(body)
  });
  if(!resp.ok){
    const txt = await resp.text();
    throw new Error("OpenAI error: " + txt);
  }
  const data = await resp.json();
  const content = data.choices?.[0]?.message?.content || '';
  // try to parse JSON from content
  try{
    const parsed = JSON.parse(content);
    return { rule, status: parsed.status||'fail', evidence: parsed.evidence||'', reasoning: parsed.reasoning||'', confidence: parsed.confidence||0 };
  }catch(e){
    // fallback: return content as reasoning
    return { rule, status: 'fail', evidence: content.slice(0,200), reasoning: 'Could not parse model JSON response.', confidence: 40 };
  }
}

app.post('/check', upload.none(), async (req, res) => {
  try{
    const { text, rules } = req.body;
    if(!text) return res.status(400).json({ error: 'Missing text' });
    let parsedRules = [];
    if(typeof rules === 'string'){
      parsedRules = JSON.parse(rules);
    } else parsedRules = rules;
    const results = [];
    for(const rule of parsedRules){
      if(OPENAI_KEY){
        try{
          const out = await openaiCheck(rule, text);
          results.push(out);
        }catch(e){
          // fallback to heuristic if OpenAI call fails
          results.push(heuristicCheck(rule, text));
        }
      } else {
        results.push(heuristicCheck(rule, text));
      }
    }
    res.json({ results });
  }catch(e){
    res.status(500).json({ error: e.message });
  }
});

const PORT = process.env.PORT || 4300;
app.listen(PORT, ()=> console.log("NIYAMR backend running on port "+PORT));