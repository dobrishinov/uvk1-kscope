#!/bin/bash
# KScope: build KScope-PC.app (the radio app; in the radio's Apps list: KScope-PC) (arm-none-eabi-gcc 13.2, Python 3)
set -euo pipefail
cd "$(dirname "$0")"
APP_VMA=${APP_VMA:-0x20000280}
LIMIT=${LIMIT:-}                 # the overlay address of F4HWN v7
SDK=sdk
PYTHON=${PYTHON:-python3}
CC=/opt/toolchain/bin/arm-none-eabi-gcc
OBJCOPY=/opt/toolchain/bin/arm-none-eabi-objcopy
command -v arm-none-eabi-gcc >/dev/null 2>&1 && { CC=arm-none-eabi-gcc; OBJCOPY=arm-none-eabi-objcopy; }
APP=kscope
APP_NAME="KScope-PC"
APP_VER="1.0.2"
export APP_VER                                 # gen_assets.py: the version on the radio's screen
APP_API_MIN=4                                  # the memory-channel service (mr)
CFLAGS="-mcpu=cortex-m0plus -mthumb -Oz -fno-tree-sink -fno-reorder-blocks -fno-move-loop-invariants -fno-ipa-cp -fno-rerun-cse-after-loop -fno-expensive-optimizations -fno-tree-loop-im -std=gnu11 -ffreestanding -fno-builtin -fno-common \
  -fomit-frame-pointer -ffunction-sections -fdata-sections -Wall -Wextra -fno-tree-vrp -I$SDK -I. -DAPP_VER_STR=\"$APP_VER\""
LDFLAGS="-nostdlib -nostartfiles -T app.ld -Wl,--defsym,APP_VMA=${APP_VMA} \
  -Wl,--gc-sections -Wl,-Map=${APP}.map -Wl,--build-id=none -Wl,--no-warn-rwx-segments"
rm -f ./*.app ./*.elf ./*.bin
# 1. the texts and images (their offsets for the blobs), 2. the screens as code blobs behind a helper
#    library, each linked at two addresses (the words that move are absolute addresses; the app adds
#    the load address, as KChat's blobs), 3. the assets with the blobs, then the app
rm -f blob_lib.bin scr_*.bin cmd_blob.bin audio_blob.bin
"$PYTHON" ./gen_assets.py "${APP}_assets.bin" "${APP}_assets.h"
NMB="${OBJCOPY%objcopy}nm"
BFLAGS="-mcpu=cortex-m0plus -mthumb -Os -fno-jump-tables -ffreestanding -fno-builtin -fno-common -ffunction-sections -fdata-sections -Wall -I$SDK -I."
"$CC" $BFLAGS -c blob_lib.c -o blob_lib.o
for b in scr_idle scr_range scr_list scr_listen; do
  "$CC" $BFLAGS -c $b.c -o $b.o
  for base in 0x0 0x1000; do
    "$CC" -nostdlib -nostartfiles -T blob_lib.ld -Wl,--gc-sections -Wl,--defsym,BASE=$base -Wl,--no-warn-rwx-segments blob_lib.o $b.o -o ${b}_$base.elf
    "$OBJCOPY" -O binary ${b}_$base.elf ${b}_$base.bin
  done
  if "$NMB" ${b}_0x0.elf | grep -q -E "__aeabi|__gnu_thumb1"; then echo "$b calls libgcc" >&2; exit 1; fi
  LIBLEN=0x$("$NMB" ${b}_0x0.elf | awk '/ __lib_end$/ {print $1}')
  "$PYTHON" ./blob_split.py ${b}_0x0.bin ${b}_0x1000.bin $LIBLEN blob_lib.bin $b.bin >/dev/null
  rm -f ${b}_0x0.bin ${b}_0x1000.bin ${b}_*.elf $b.o
done
rm -f blob_lib.o
# the two blobs that stand alone: the rare commands, the USB audio
RFLAGS="${BFLAGS/-Os/-Oz} -fno-tree-sink -fno-reorder-blocks -fno-move-loop-invariants -fno-ipa-cp -fno-rerun-cse-after-loop -fno-expensive-optimizations -fno-tree-loop-im -fomit-frame-pointer -fno-tree-vrp"   # the app's own flags for size
for b in cmd_blob audio_blob; do
  "$CC" $RFLAGS -c $b.c -o $b.o
  for base in 0x0 0x1000; do
    "$CC" -nostdlib -nostartfiles -T blob_raw.ld -Wl,--gc-sections -Wl,--defsym,BASE=$base -Wl,--no-warn-rwx-segments $b.o -o ${b}_$base.elf
    "$OBJCOPY" -O binary ${b}_$base.elf ${b}_$base.bin
  done
  if "$NMB" ${b}_0x0.elf | grep -q -E "__aeabi|__gnu_thumb1"; then echo "$b calls libgcc" >&2; exit 1; fi
  "$PYTHON" ./blob_split.py ${b}_0x0.bin ${b}_0x1000.bin 0 ${b}_nolib.bin $b.bin
  rm -f ${b}_0x0.bin ${b}_0x1000.bin ${b}_*.elf $b.o ${b}_nolib.bin
done
"$PYTHON" ./gen_assets.py "${APP}_assets.bin" "${APP}_assets.h"
"$CC" $CFLAGS $LDFLAGS "${APP}_app.c" -lgcc -o "${APP}.elf"
"$OBJCOPY" -O binary "${APP}.elf" "${APP}.bin"
# 0.2.1: no --screensaver. With it the radio's screen saver (if set in its menu) would draw into the frame buffer, which is the
# sound's ring while it streams, and the app ended the saver at once anyway, so the backlight never went off. Without it the
# backlight goes off after the radio's own time, whatever the menu says.
"$PYTHON" "$SDK/pack_app.py" "${APP}.bin" "${APP_NAME}.app" --name "$APP_NAME" --ver "$APP_VER" \
  --api-min "$APP_API_MIN" --vma "$APP_VMA" --require serial --require fm --require sysinfo --assets "${APP}_assets.bin" >/dev/null
NM="${OBJCOPY%objcopy}nm"
END=$("$NM" "${APP}.elf" | awk '/ __app_end$/ {print $1}')
echo "${APP_NAME}.app ${APP_VER}: $(( 0x$END - APP_VMA )) of 4096 B used ($(( APP_VMA + 4096 - 0x$END )) free), $(wc -c < ${APP}_assets.bin) B of assets"
