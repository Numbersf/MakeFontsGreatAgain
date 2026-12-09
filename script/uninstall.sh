#!/system/bin/sh

STATE_DIR="/data/adb/MFGA"
if [ -d /data/adb/service.d ]; then
  ONESHOT="/data/adb/service.d/mfga_gms_restore.sh"
  RUN_NOW=0
else
  ONESHOT="/data/local/tmp/mfga_gms_restore.sh"
  RUN_NOW=1
fi

cat > "$ONESHOT" <<'SCRIPT'
#!/system/bin/sh
GMS_PKG="com.google.android.gms"
COMPS="com.google.android.gms.fonts.update.UpdateSchedulerService com.google.android.gms.fonts.provider.FontsProvider"

# 1) 等系统和包管理器就绪, 还原 GMS 字体组件
i=0
while { [ "$(getprop sys.boot_completed)" != "1" ] || ! pm path "$GMS_PKG" >/dev/null 2>&1; } && [ $i -lt 120 ]; do
  sleep 2
  i=$((i+1))
done
for d in /data/user/*; do
  [ -d "$d" ] || continue
  U="${d##*/}"
  for C in $COMPS; do
    pm default-state --user "$U" "$GMS_PKG/$C" >/dev/null 2>&1 || pm enable --user "$U" "$GMS_PKG/$C" >/dev/null 2>&1
  done
done

# 2) 等用户解锁 (CE 存储可读) 后, 恢复被 chmod 000 的 APP 内置字体权限
i=0
while [ ! -d /sdcard/Android ] && [ $i -lt 1800 ]; do
  sleep 2
  i=$((i+1))
done
if [ -d /sdcard/Android ]; then
  find /data/user/0/com.dragon.read/files/font -type f \( -iname "*.ttf" -o -iname "*.otf" -o -iname "*.ttc" \) -exec chmod 600 {} \;
  find /data/user/0/com.qidian.QDReader/files/truetype_fonts -type f \( -iname "*.ttf" -o -iname "*.otf" -o -iname "*.ttc" \) -exec chmod 600 {} \;
  rm -f "$0"
fi
# 超时仍未解锁时保留本脚本, 下次开机继续尝试
SCRIPT
chmod 755 "$ONESHOT"

if [ "$RUN_NOW" = "1" ] || [ "$(getprop sys.boot_completed)" = "1" ]; then
  ( sh "$ONESHOT" </dev/null >/dev/null 2>&1 & )
fi

rm -rf "$STATE_DIR"
