#!/usr/bin/env bash
# Fills in supabase/003_scheduler.template.sql with the live website address and the
# CRON_SECRET from .env.local, then copies the SQL to the clipboard (Mac).
# Usage: ./scripts/scheduler-sql.sh https://your-site.vercel.app
set -euo pipefail
cd "$(dirname "$0")/.."

site="${1:-}"
if [[ ! "$site" =~ ^https://[A-Za-z0-9.-]+$ ]]; then
  echo "Usage: ./scripts/scheduler-sql.sh https://your-site.vercel.app   (the live link, no slash at the end)"
  exit 1
fi
secret="$(grep -E '^CRON_SECRET=' .env.local | cut -d= -f2-)"
if [[ ! "$secret" =~ ^[A-Za-z0-9]{20,}$ ]]; then
  echo "CRON_SECRET in .env.local is missing or has unexpected characters."
  exit 1
fi

out="supabase/003_scheduler.local.sql"   # contains the secret; ignored by git
sed -e "s|__DELIVER_URL__|${site}/api/cron/deliver|" -e "s|__CRON_SECRET__|${secret}|" \
  supabase/003_scheduler.template.sql > "$out"
pbcopy < "$out"
echo "✅ Scheduler SQL for ${site} is copied to your clipboard."
echo "   Now paste it in Supabase: SQL Editor -> New query -> Run."
