import { DurableObject } from "cloudflare:workers";

const DEBOUNCE_MS = 10 * 60 * 1000; // ۱۰ دقیقه صبر بعد از آخرین کامیت
const MAX_WAIT_MS = 60 * 60 * 1000; // حداکثر ۶۰ دقیقه انتظار از اولین کامیت
const RETRY_BASE_MS = 60 * 1000; // اولین تلاش مجدد دیسپچ: ۶۰ ثانیه
const RETRY_MAX_MS = 60 * 60 * 1000; // سقف فاصله تلاش‌های مجدد: ۶۰ دقیقه
const MAX_DISPATCH_ATTEMPTS = 8; // بعد از ۸ تلاش ناموفق، ریپو از صف حذف و لاگ می‌شود
const WEBHOOK_COMMITS_LIMIT = 20; // گیت‌هاب در payload وبهوک push حداکثر ۲۰ کامیت می‌فرستد

export default {
  async fetch(request, env) {
    if (request.method === "GET") {
      return new Response("mxc-build-trigger is running", { status: 200 });
    }
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    const signature = request.headers.get("x-hub-signature-256") || "";
    const event = request.headers.get("x-github-event") || "";
    const bodyText = await request.text();

    const isValid = await verifyGitHubSignature(env.WEBHOOK_SECRET, bodyText, signature);
    if (!isValid) {
      return new Response("Invalid signature", { status: 401 });
    }

    if (event === "ping") {
      return new Response("Pong", { status: 200 });
    }

    if (event !== "push") {
      return new Response("Ignored event", { status: 200 });
    }

    let payload;
    try {
      payload = JSON.parse(bodyText);
    } catch {
      return new Response("Invalid JSON payload", { status: 400 });
    }

    const repoFullName = String(payload.repository?.full_name || "").toLowerCase();
    if (!repoFullName) {
      return new Response("Missing repository info", { status: 400 });
    }
    if (payload.deleted) {
      return new Response("Branch deleted", { status: 200 });
    }
    const defaultBranchRef = `refs/heads/${payload.repository?.default_branch || "main"}`;
    if (payload.ref !== defaultBranchRef) {
      return new Response("Not default branch", { status: 200 });
    }

    const builderRepo = String(env.BUILDER_REPO || "kcproperty/mxc-builder").toLowerCase();
    const coreRepo = String(env.CORE_REPO || "amirmxc/astro-mxc-property").toLowerCase();
    const configsRepo = String(env.CONFIGS_REPO || "amirmxc/property-client-configs").toLowerCase();
    const clientPrefix = String(env.CLIENT_ORG_PREFIX || "kcproperty/").toLowerCase();

    const commits = Array.isArray(payload.commits) ? payload.commits : [];
    const changedFiles = commits.flatMap((c) => [
      ...(c.added || []),
      ...(c.modified || []),
      ...(c.removed || []),
    ]);

    // اگر لیست کامیت‌های وبهوک بریده شده باشد یا push از نوع forced باشد، محافظه‌کارانه بیلد می‌کنیم
    const commitsTruncated =
      (typeof payload.size === "number" && payload.size > commits.length) ||
      commits.length >= WEBHOOK_COMMITS_LIMIT;

    let relevant = false;
    let full = false;

    if (repoFullName === coreRepo) {
      // تغییر هسته → بیلد کامل همه مشتریان
      relevant = true;
      full = true;
    } else if (repoFullName === configsRepo) {
      // تغییر تنظیمات/overrideها → بیلد کامل همه مشتریان
      relevant =
        payload.forced === true ||
        commitsTruncated ||
        changedFiles.some((f) => f === "clientConfigs.json" || f.startsWith("overrides/"));
      full = relevant;
    } else if (repoFullName.startsWith(clientPrefix) && repoFullName !== builderRepo) {
      relevant =
        payload.forced === true ||
        commitsTruncated ||
        changedFiles.some((f) => f.startsWith("content/") || f.startsWith("data/"));
    }

    if (!relevant) {
      return new Response("No relevant changes", { status: 200 });
    }

    const id = env.BUILD_DEBOUNCER.idFromName("global-debouncer");
    const stub = env.BUILD_DEBOUNCER.get(id);
    await stub.scheduleBuild(repoFullName, full);

    return new Response(
      `Debounced build scheduled for ${repoFullName}${full ? " (full rebuild)" : ""}`,
      { status: 202 }
    );
  },
};

export class BuildDebouncer extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this._storageQueue = Promise.resolve();
  }

  // قفل صف برای جلوگیری از تداخل خواندن/نوشتن storage بین scheduleBuild و alarm
  _withStorageLock(fn) {
    const run = this._storageQueue.then(fn, fn);
    this._storageQueue = run.catch(() => {});
    return run;
  }

  async scheduleBuild(repo, full = false) {
    await this._withStorageLock(async () => {
      const now = Date.now();
      const pending = (await this.ctx.storage.get("pending")) || {};
      const existing = pending[repo];
      const firstPushAt = existing ? existing.firstPushAt : now;

      pending[repo] = {
        firstPushAt,
        lastPushAt: now,
        full: Boolean(full || (existing && existing.full)),
        attempts: 0, // push جدید شمارنده تلاش‌های ناموفق را صفر می‌کند
        runAt: Math.min(now + DEBOUNCE_MS, firstPushAt + MAX_WAIT_MS),
      };

      await this.ctx.storage.put("pending", pending);
      await this.ctx.storage.setAlarm(nextAlarmTime(pending));
    });
  }

  async alarm() {
    const prep = await this._withStorageLock(async () => {
      const now = Date.now();
      const pending = (await this.ctx.storage.get("pending")) || {};
      const entries = Object.entries(pending);
      if (entries.length === 0) return null;

      const ready = entries.filter(([, v]) => v.runAt <= now);
      if (ready.length === 0) {
        await this.ctx.storage.setAlarm(nextAlarmTime(pending));
        return null;
      }

      return {
        snapshot: structuredClone(pending),
        ready,
      };
    });

    if (!prep) return;

    const { snapshot, ready } = prep;
    const full = ready.some(([, v]) => v.full);
    const targetRepo = full ? "" : ready.map(([repo]) => repo).join(",");

    let ok = false;
    let status = 0;
    let errorText = "";
    try {
      const builderRepo = this.env.BUILDER_REPO || "kcproperty/mxc-builder";
      const workflow = this.env.BUILDER_WORKFLOW || "deploy-static-assets.yml";
      const res = await fetch(
        `https://api.github.com/repos/${builderRepo}/actions/workflows/${workflow}/dispatches`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.env.GH_DISPATCH_TOKEN}`,
            Accept: "application/vnd.github+json",
            "User-Agent": "mxc-property-build-trigger",
            "X-GitHub-Api-Version": "2022-11-28",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ref: this.env.WORKFLOW_REF || "main",
            inputs: { target_repo: targetRepo },
          }),
        }
      );
      ok = res.ok;
      status = res.status;
      if (!ok) errorText = await res.text();
    } catch (err) {
      // خطای شبکه هم مثل پاسخ ناموفق مدیریت می‌شود تا بیلدها گم نشوند
      errorText = String(err);
    }

    await this._withStorageLock(async () => {
      const now = Date.now();
      const latest = (await this.ctx.storage.get("pending")) || {};

      if (ok) {
        // بیلد کامل، همه entryهای بدون تغییر را پوشش می‌دهد؛ فقط آن‌ها حذف شوند
        const dispatched = full ? Object.keys(snapshot) : ready.map(([repo]) => repo);
        for (const repo of dispatched) {
          const cur = latest[repo];
          const old = snapshot[repo];
          if (cur && old && cur.lastPushAt === old.lastPushAt && cur.firstPushAt === old.firstPushAt) {
            delete latest[repo];
          }
        }
        console.log(`Dispatched ${full ? "FULL rebuild" : targetRepo} (HTTP ${status})`);
      } else {
        console.error(`GitHub dispatch failed (HTTP ${status}): ${errorText}`);
        for (const [repo] of ready) {
          const cur = latest[repo] || snapshot[repo];
          const attempts = (cur.attempts || 0) + 1;
          if (attempts >= MAX_DISPATCH_ATTEMPTS) {
            console.error(
              `Dropping ${repo} after ${attempts} failed dispatch attempts. Re-trigger manually via workflow_dispatch.`
            );
            delete latest[repo];
          } else {
            const delay = Math.min(RETRY_BASE_MS * 2 ** (attempts - 1), RETRY_MAX_MS);
            latest[repo] = { ...cur, attempts, runAt: now + delay };
          }
        }
      }

      await this.ctx.storage.put("pending", latest);
      if (Object.keys(latest).length > 0) {
        await this.ctx.storage.setAlarm(nextAlarmTime(latest));
      } else {
        await this.ctx.storage.deleteAlarm();
      }
    });
  }
}

function nextAlarmTime(pending) {
  return Math.min(...Object.values(pending).map((v) => v.runAt));
}

async function verifyGitHubSignature(secret, payload, headerSig) {
  if (!secret || !/^sha256=[0-9a-f]{64}$/i.test(headerSig)) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"]
  );
  const sigBytes = hexToBytes(headerSig.slice(7));
  return crypto.subtle.verify("HMAC", key, sigBytes, encoder.encode(payload));
}

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}