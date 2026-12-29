// 静态检查：node tests/validate.js
const fs = require('fs');
const path = require('path');

let errors = 0;
function fail(msg) {
  errors += 1;
  console.error('ERROR', msg);
}

const app = JSON.parse(fs.readFileSync('app.json', 'utf8'));
for (const pg of app.pages) {
  for (const ext of ['.js', '.json', '.wxml', '.wxss']) {
    if (!fs.existsSync(pg + ext)) fail('missing page file ' + pg + ext);
  }
}

function walk(dir, ext) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) out.push(...walk(full, ext));
    else if (full.endsWith(ext)) out.push(full);
  }
  return out;
}

// JSON parse + component paths
for (const file of walk('.', '.json')) {
  if (file.startsWith('node_modules') || file.startsWith('.git')) continue;
  let json;
  try {
    json = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    fail('invalid JSON ' + file + ': ' + e.message);
    continue;
  }
  const comps = json.usingComponents || {};
  for (const key of Object.keys(comps)) {
    const target = comps[key].startsWith('/') ? '.' + comps[key] : path.join(path.dirname(file), comps[key]);
    for (const ext of ['.js', '.json', '.wxml', '.wxss']) {
      if (!fs.existsSync(target + ext)) fail('missing component file ' + target + ext + ' referenced by ' + file);
    }
  }
}

// relative require paths
for (const file of walk('.', '.js')) {
  if (file.startsWith('node_modules') || file.startsWith('.git') || file.startsWith('tests')) continue;
  const src = fs.readFileSync(file, 'utf8');
  const re = /require\(['"](\.[^'"]+)['"]\)/g;
  let m;
  while ((m = re.exec(src))) {
    const target = path.join(path.dirname(file), m[1]);
    if (!fs.existsSync(target) && !fs.existsSync(target + '.js')) {
      fail('missing require target ' + target + ' in ' + file);
    }
  }
}

// WXML handlers exist in page/component JS
for (const file of walk('.', '.wxml')) {
  if (file.startsWith('node_modules')) continue;
  const src = fs.readFileSync(file, 'utf8');
  const js = fs.readFileSync(file.replace(/\.wxml$/, '.js'), 'utf8');
  const re = /(?:bind|catch)[a-zA-Z]+="([^"{}]+)"/g;
  let m;
  while ((m = re.exec(src))) {
    const handler = m[1];
    const fnRe = new RegExp('(^|[^A-Za-z0-9_])' + handler.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\(');
    if (!fnRe.test(js)) fail('handler missing: ' + handler + ' in ' + file);
  }
  // rough tag balance check for common containers
  for (const tag of ['view', 'text', 'block', 'button', 'scroll-view']) {
    const opens = (src.match(new RegExp('<' + tag + '(?=[\\s>])', 'g')) || []).length;
    const closes = (src.match(new RegExp('</' + tag + '>', 'g')) || []).length;
    if (opens !== closes) fail('tag mismatch <' + tag + '> open ' + opens + ' close ' + closes + ' in ' + file);
  }
}

// basic CSS brace balance
for (const file of walk('.', '.wxss')) {
  if (file.startsWith('node_modules')) continue;
  const src = fs.readFileSync(file, 'utf8');
  const opens = (src.match(/\{/g) || []).length;
  const closes = (src.match(/\}/g) || []).length;
  if (opens !== closes) fail('WXSS brace mismatch in ' + file);
}

if (errors === 0) console.log('Static validation passed: ' + app.pages.length + ' pages');
else {
  console.error(errors + ' problem(s) found');
  process.exit(1);
}
