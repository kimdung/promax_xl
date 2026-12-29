"""HUD giả lập trên máy tính: quảng bá service xADAS HUD Link, nhận khung từ xADAS và in ra.

Dùng để xem xADAS gửi gì khi chưa có HUD hay bo ESP32. Cần Bluetooth trên máy và thư viện bless
(chạy được trên macOS, Linux, Windows):

    python3 -m venv .venv && .venv/bin/pip install bless
    .venv/bin/python tools/hud-sim.py

macOS không phát tên thiết bị cho ứng dụng, nên trong xADAS HUD này hiện là "HUD Link".
"""
import asyncio
import signal
import time

from bless import BlessServer, GATTAttributePermissions, GATTCharacteristicProperties

SERVICE = "39b30001-52bb-461f-a6fd-c2ff0f067cfe"
FRAME = "39b30002-52bb-461f-a6fd-c2ff0f067cfe"
STATES = ["chờ", "đang đo", "dừng vì chậm", "nóng máy", "mất hình"]
LEVELS = ["không có số", "an toàn", "gần", "quá gần", "chưa phán được"]

last_at = None


def describe(b: bytes) -> str:
    if len(b) < 10 or b[0] != 1:
        return "bỏ khung: " + b.hex(" ")
    imperial = b[4] & 0x01
    distance = b[6] | b[7] << 8
    minimum = b[8] | b[9] << 8

    def value(v, none, unit):
        return "—" if v == none else f"{v} {unit}"

    state = STATES[b[2]] if b[2] < len(STATES) else f"state {b[2]}"
    level = LEVELS[b[3]] if b[3] < len(LEVELS) else f"level {b[3]}"
    return (
        f"#{b[1]:3d} {state}, {level}{' (THỬ)' if b[4] & 0x02 else ''}"
        f" | xe trước {value(distance, 0xFFFF, 'ft' if imperial else 'm')}"
        f" | tối thiểu {value(minimum, 0xFFFF, 'ft' if imperial else 'm')}"
        f" | tốc độ {value(b[5], 0xFF, 'mph' if imperial else 'km/h')}"
    )


def on_write(characteristic, value, **kwargs):
    global last_at
    now = time.monotonic()
    gap = "" if last_at is None else f"  (+{(now - last_at) * 1000:.0f} ms)"
    last_at = now
    print(time.strftime("%H:%M:%S"), describe(bytes(value)), gap, flush=True)
    characteristic.value = value


def on_read(characteristic, **kwargs):
    return characteristic.value


async def main():
    server = BlessServer(name="xADAS HUD")
    server.read_request_func = on_read
    server.write_request_func = on_write
    await server.add_new_service(SERVICE)
    properties = GATTCharacteristicProperties.write | GATTCharacteristicProperties.write_without_response
    await server.add_new_characteristic(SERVICE, FRAME, properties, None, GATTAttributePermissions.writeable)
    await server.start()
    print("Đang quảng bá HUD Link giả lập. Trong xADAS: Cài đặt › Tùy chỉnh › Kết nối HUD. Ctrl+C để dừng.", flush=True)
    # Ctrl+C: vòng lặp CoreBluetooth trên macOS nuốt KeyboardInterrupt, nên bắt tín hiệu trong asyncio.
    stop = asyncio.Event()
    loop = asyncio.get_running_loop()
    for sig in (signal.SIGINT, signal.SIGTERM):
        try:
            loop.add_signal_handler(sig, stop.set)
        except NotImplementedError:  # Windows: dùng KeyboardInterrupt mặc định
            pass
    try:
        await stop.wait()
    finally:
        await server.stop()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
