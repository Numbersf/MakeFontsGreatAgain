#!/system/bin/sh
# 请不要硬编码/magisk/modname/...;相反，请使用$MODDIR/...
# 这将使您的脚本兼容，即使Magisk以后改变挂载点
MODDIR=${0%/*}
# 此脚本将在post-fs-data模式下执行

STATE_DIR="/data/adb/MFGA"
if [ -f "$STATE_DIR/gms_block" ] && [ -d /data/fonts ]; then
  rm -rf /data/fonts/* 2>/dev/null
  echo "$(date '+%m-%d %H:%M:%S') post-fs-data: purged /data/fonts" >> "$STATE_DIR/boot.log" 2>/dev/null
fi
