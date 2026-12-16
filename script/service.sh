#!/system/bin/sh
MODDIR=${0%/*}

STATE_DIR="/data/adb/MFGA"
FLAG="$STATE_DIR/gms_block"
LOG="$STATE_DIR/boot.log"

mlog() { echo "$(date '+%m-%d %H:%M:%S') $*" >> "$LOG" 2>/dev/null; }

if [ -f "$FLAG" ]; then
  (
    [ -f "$LOG" ] && [ "$(wc -c < "$LOG" 2>/dev/null)" -gt 65536 ] && : > "$LOG"

    i=0
    while [ "$(getprop sys.boot_completed)" != "1" ] && [ $i -lt 150 ]; do
      sleep 2; i=$((i+1))
    done
    mlog "service: boot_completed=$(getprop sys.boot_completed)"

    apply_block() {
      n=0
      while [ $n -lt 10 ]; do
        n=$((n+1))
        out=$(MODE=web sh "$MODDIR/action.sh" block 2>&1); rc=$?
        if [ "$rc" -eq 0 ] && [ "$(sh "$MODDIR/action.sh" status 2>/dev/null)" = "1" ]; then
          mlog "service: block ok (try $n)"
          return 0
        fi
        mlog "service: block failed rc=$rc (try $n): $(echo "$out" | tail -n 2 | tr '\n' ' ')"
        sleep 6
      done
      return 1
    }

    apply_block || mlog "service: gave up applying block"

    for w in 60 120; do
      sleep "$w"
      [ -f "$FLAG" ] || break
      if [ "$(sh "$MODDIR/action.sh" status 2>/dev/null)" != "1" ]; then
        mlog "service: recheck found block lost, re-applying"
        apply_block
      fi
    done
  ) </dev/null >/dev/null 2>&1 &
fi

sleep 32

MODPATH="$MODDIR"
. "$MODPATH/lang/lang.sh"

# 发送开机通知
su -lp 2000 -c "cmd notification post -S bigtext -t '$NOTIFY_TITLE' '$NOTIFY_TAG' '$NOTIFY_BODY'"

# 取消部分APP内置字体权限
find /data/user/0/com.dragon.read/files/font -type f \( -iname "*.ttf" -o -iname "*.otf" -o -iname "*.ttc" \) -exec chmod 000 {} \;
find /data/user/0/com.qidian.QDReader/files/truetype_fonts -type f \( -iname "*.ttf" -o -iname "*.otf" -o -iname "*.ttc" \) -exec chmod 000 {} \;
