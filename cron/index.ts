import "dotenv/config";
import { matchSweep, reminderSweep, unmatchedRefundSweep } from "@/lib/sweep";
import { settlementSweep } from "@/lib/settlement";
import { MATCH_SWEEP_INTERVAL_SECONDS } from "@/lib/config";

async function tick(): Promise<void> {
  const jobs: Array<[string, () => Promise<number>]> = [
    ["matchSweep", matchSweep],
    ["unmatchedRefundSweep", unmatchedRefundSweep],
    ["reminderSweep", reminderSweep],
    ["settlementSweep", settlementSweep],
  ];

  for (const [name, job] of jobs) {
    try {
      const count = await job();
      if (count > 0) console.log(`[cron] ${name}: ${count}`);
    } catch (err) {
      console.error(`[cron] ${name} failed:`, err);
    }
  }
}

const intervalMs = MATCH_SWEEP_INTERVAL_SECONDS * 1000;
console.log(`[cron] starting, interval=${MATCH_SWEEP_INTERVAL_SECONDS}s`);
tick();
setInterval(tick, intervalMs);
