#!/system/bin/sh
# MFGA - GMS 字体屏蔽控制脚本
#
# 用法: sh action.sh [block|restore|status]
#   block    屏蔽: 禁用 GMS 字体组件 + 清理 GMS 字体缓存, 并记录开关状态
#   restore  恢复: 把 GMS 字体组件恢复为系统默认状态, 并清除开关状态
#   status   仅输出当前状态: 1=已屏蔽 0=未屏蔽 (供 WebUI 读取开关初始值)
#   (无参数) 管理器 Action 按钮: 按当前状态切换, 音量下键确认 / 音量上键退出
#

MODPATH=${0%/*}
[ "$MODPATH" = "$0" ] && MODPATH=.
ACTION="$1"
MODE="${MODE:-}"

GMS_PKG="com.google.android.gms"
COMP_UPDATE="com.google.android.gms.fonts.update.UpdateSchedulerService"
COMP_PROVIDER="com.google.android.gms.fonts.provider.FontsProvider"
GMS_COMPS="$COMP_UPDATE $COMP_PROVIDER"

STATE_DIR="/data/adb/MFGA"
FLAG="$STATE_DIR/gms_block"
NO_DUMP="$STATE_DIR/pm_dump_unreliable"


pm_ready() {
  command -v pm >/dev/null 2>&1 && pm path "$GMS_PKG" >/dev/null 2>&1
}

list_users() {
  for d in /data/user/*; do
    [ -d "$d" ] && echo "${d##*/}"
  done
}

gms_in_user() {
  pm path --user "$1" "$GMS_PKG" >/dev/null 2>&1
}

provider_listed_disabled() {
  pm dump "$GMS_PKG" 2>/dev/null | sed -n '/^ *disabledComponents:/,/:/p' | grep -q "^ *$COMP_PROVIDER *$"
}

gms_font_files_present() {
  [ -n "$(find /data/fonts/files -type f 2>/dev/null | head -n 1)" ]
}

gms_is_blocked() {
  if pm_ready; then
    if provider_listed_disabled; then
      gms_font_files_present && return 1
      return 0
    fi
    if [ -f "$NO_DUMP" ] && [ -f "$FLAG" ]; then
      gms_font_files_present && return 1
      return 0
    fi
    return 1
  fi
  [ -f "$FLAG" ]
}

if [ "$ACTION" = "status" ]; then
  if gms_is_blocked; then echo 1; else echo 0; fi
  exit 0
fi

. "$MODPATH/lang/lang.sh"


CONFIRM_ACTION() {
  echo "$1"

  SECONDS_WAIT=10
  while true; do
    event=$(timeout $SECONDS_WAIT getevent -ql | grep -m 1 -E "KEY_VOLUMEUP|KEY_VOLUMEDOWN")

    if [ -z "$event" ]; then
      echo "$(msg NO_KEY_DEFAULT)"
      exit 0
    elif echo "$event" | grep -q "KEY_VOLUMEUP"; then
      echo "$(msg VOL_UP_EXIT)"
      exit 0
    elif echo "$event" | grep -q "KEY_VOLUMEDOWN"; then
      echo "$(msg VOL_DOWN)"
      break
    fi
  done
}

CHECK_PM() {
  echo "$(msg PM_CHECK)"
  if ! command -v pm >/dev/null 2>&1; then
    echo "$(msg PM_MISSING)"
    exit 1
  fi
  if ! pm path "$GMS_PKG" >/dev/null 2>&1; then
    echo "$(msg NO_GMS)"
    exit 1
  fi
}

DISABLE_GMSF() {
  echo "$(msg DISABLE_GMS)"
  USERS=$(list_users)
  [ -z "$USERS" ] && echo "$(msg NO_USER_PROFILE)"

  fail=0
  for U in $USERS; do
    gms_in_user "$U" || continue
    for C in $GMS_COMPS; do
      if ! pm disable --user "$U" "$GMS_PKG/$C" >/dev/null 2>&1; then
        echo "$(msg COMP_FAIL) user $U: $C"
        fail=1
      fi
    done
  done
  [ "$fail" -eq 0 ] && echo "$(msg DISABLE_DONE)"
  return $fail
}

ENABLE_GMSF() {
  echo "$(msg ENABLE_GMS)"
  USERS=$(list_users)
  [ -z "$USERS" ] && echo "$(msg NO_USER_PROFILE)"

  fail=0
  for U in $USERS; do
    gms_in_user "$U" || continue
    for C in $GMS_COMPS; do
      if ! pm default-state --user "$U" "$GMS_PKG/$C" >/dev/null 2>&1; then
        if ! pm enable --user "$U" "$GMS_PKG/$C" >/dev/null 2>&1; then
          echo "$(msg COMP_FAIL) user $U: $C"
          fail=1
        fi
      fi
    done
  done
  [ "$fail" -eq 0 ] && echo "$(msg ENABLE_DONE)"
  return $fail
}

DEL_GMSF() {
  echo "$(msg DEL_GMS_FONT)"

  if [ -d /data/fonts ]; then
    echo "$(msg DEL_DATA_FONTS)"
    cmd font clear >/dev/null 2>&1
    rm -rf /data/fonts/*
    echo "$(msg DEL_DATA_DONE)"
  fi

  for D in /data/user/*/"$GMS_PKG"/files/fonts /data/user_de/*/"$GMS_PKG"/files/fonts; do
    [ -d "$D" ] && rm -rf "$D"
  done
  echo "$(msg DEL_ALL_DONE)"
}

DO_BLOCK() {
  echo "$(msg GMS_START)"
  echo "$(msg GMS_TEST)"
  CHECK_PM
  DISABLE_GMSF
  rc=$?
  DEL_GMSF
  if [ "$rc" -eq 0 ]; then
    mkdir -p "$STATE_DIR" && : > "$FLAG"
    if provider_listed_disabled; then
      rm -f "$NO_DUMP"
    else
      : > "$NO_DUMP"
    fi
  fi
  return $rc
}

DO_RESTORE() {
  echo "$(msg GMS_RESTORE_START)"
  CHECK_PM
  ENABLE_GMSF
  rc=$?
  [ "$rc" -eq 0 ] && rm -f "$FLAG" "$NO_DUMP"
  return $rc
}


echo "$(msg POWERED)"

if [ -z "$ACTION" ]; then
  if [ "$MODE" != "web" ]; then
    echo "$(msg KEY_WARNING)"
  fi
  if gms_is_blocked; then
    echo "$(msg GMS_STATE_ON)"
    [ "$MODE" != "web" ] && CONFIRM_ACTION "$(msg ACTION_CONFIRM_RESTORE)"
    ACTION="restore"
  else
    echo "$(msg GMS_STATE_OFF)"
    [ "$MODE" != "web" ] && CONFIRM_ACTION "$(msg ACTION_CONFIRM_BLOCK)"
    ACTION="block"
  fi
fi

case "$ACTION" in
  block)   DO_BLOCK ;;
  restore) DO_RESTORE ;;
  *)       echo "usage: sh action.sh [block|restore|status]"; exit 2 ;;
esac
RC=$?

if [ "$MODE" != "web" ] && [ -z "$1" ]; then
  echo "$(msg ALL_DONE)"
  echo "$(msg WAIT_TOUCH)"
  getevent -l | grep -m 1 "BTN_TOUCH"
  echo "$(msg TOUCH_EXIT)"
fi

exit $RC