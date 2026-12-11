// Lab 5 Deprecation & Security Audit
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKIP_DIRS = new Set(['node_modules', 'dist', 'coverage', '.git', 'legacy', 'scripts', 'verification']);
const EXTS = new Set(['.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx', '.json', '.css', '.html']);

const RULES = [
  [/ReactDOM\.render\s*\(/, 'Deprecated ReactDOM.render() -> createRoot(container).render()'],
  [/['"]react-ticker['"]|['"]react-virtualized-legacy['"]/, 'Dead UI library -> pure CSS @keyframes marquee'],
  [/@material-ui\/|['"]styled-components['"]|['"]phosphor-react['"]/, 'Retired UI package -> semantic CSS Modules / native CSS'],
  [/firebase\/compat|firebase\.auth\s*\(|firebase\.initializeApp\s*\(/, 'Legacy Firebase v8 namespaced SDK -> Firebase v10+ modular SDK'],
  [/useNewUrlParser|useUnifiedTopology/, 'Deprecated Mongoose connect flags -> plain mongoose.connect(uri)'],
  [/\.exec\s*\(\s*(function|\()/, 'Mongoose 5 callback -> await .lean() / .exec()'],
  [/mongodb(\+srv)?:\/\/[^\s'"`]*@/, 'Hardcoded MongoDB credentials -> process.env.MONGODB_URI'],
  [/AIza[0-9A-Za-z_-]{20,}/, 'Hardcoded Firebase/Google API key -> env variable'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'Hardcoded private key -> env variable'],
];

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (!SKIP_DIRS.has(name)) yield* walk(full);
    } else if (EXTS.has(extname(name)) && name !== 'package-lock.json') {
      yield full;
    }
  }
}

const violations = [];
for (const file of walk(ROOT)) {
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    for (const [re, msg] of RULES) {
      if (re.test(line)) violations.push(`${relative(ROOT, file)}:${i + 1}  ${msg}`);
    }
  });
}

if (violations.length > 0) {
  console.error(`Lab 5 deprecation audit FAILED — ${violations.length} violation(s):`);
  violations.forEach((v) => console.error('  ' + v));
  process.exit(1);
}
console.log('Lab 5 deprecation audit passed — 0 violations.');
