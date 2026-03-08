/**
 * Phase 5: Scheduler. Runs Phase 1 (scrape) daily at 10:00 PM IST.
 * Phase 2/3 read data from disk per request, so no reload step needed.
 */

const path = require('path');
const { spawn } = require('child_process');

const repoRoot = path.resolve(__dirname, '..');
const phase1Dir = path.join(repoRoot, 'phase1');

const CRON_SCHEDULE = '0 22 * * *';
const TZ = 'Asia/Kolkata';

function log(msg) {
  const ts = new Date().toISOString();
  console.log(`[${ts}] ${msg}`);
}

/**
 * Run Phase 1 scraper: cd phase1 && npm run scrape.
 * Uses PLAYWRIGHT_USE_SYSTEM_CHROME=1 for environments where Chromium path fails.
 */
function runPhase1() {
  return new Promise((resolve, reject) => {
    log('Phase 5: Starting Phase 1 (data ingestion)...');
    const env = { ...process.env, PLAYWRIGHT_USE_SYSTEM_CHROME: '1' };
    const child = spawn(/^win/.test(process.platform) ? 'npm.cmd' : 'npm', ['run', 'scrape'], {
      cwd: phase1Dir,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; process.stdout.write(chunk); });
    child.stderr.on('data', (chunk) => { stderr += chunk; process.stderr.write(chunk); });

    child.on('close', (code) => {
      if (code === 0) {
        log('Phase 5: Phase 1 completed successfully. Next chat request will use new data.');
        resolve();
      } else {
        log(`Phase 5: Phase 1 exited with code ${code}. Keeping previous data.`);
        reject(new Error(`Phase 1 exited with code ${code}`));
      }
    });

    child.on('error', (err) => {
      log(`Phase 5: Failed to start Phase 1: ${err.message}`);
      reject(err);
    });
  });
}

function runScheduledJob() {
  runPhase1().catch((err) => {
    console.error('Phase 5 job error:', err.message);
  });
}

function main() {
  const runNow = process.argv.includes('--run-now');

  if (runNow) {
    log('Phase 5: Running Phase 1 once (--run-now).');
    runPhase1()
      .then(() => process.exit(0))
      .catch(() => process.exit(1));
    return;
  }

  const cron = require('node-cron');
  const schedule = cron.schedule(CRON_SCHEDULE, runScheduledJob, {
    timezone: TZ,
  });

  log(`Phase 5: Scheduler started. Phase 1 will run daily at 10:00 PM IST (${TZ}).`);
  log('Use --run-now to run Phase 1 once and exit.');
  schedule.start();
}

main();
