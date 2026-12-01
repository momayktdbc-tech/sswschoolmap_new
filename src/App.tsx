import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Eye,
  EyeOff,
  LampFloor,
  MapPin,
  Moon,
  RotateCcw,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import {
  CAMPUS_LOCATIONS,
  ZONE_META,
  type CampusLocation,
  type ZoneId,
} from './data/locations';
import { SchoolMapEngine } from './scene/SchoolMapEngine';
import { downloadStandaloneSingleHtml } from './utils/exportSingleHtml';

function formatHourThai(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.round((hour - Math.floor(hour)) * 60);
  const hh = String(h).padStart(2, '0');
  const mm = String(m === 60 ? 0 : m).padStart(2, '0');
  return `${hh}:${mm} น.`;
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SchoolMapEngine | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [timeHour, setTimeHour] = useState<number>(10.5);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [menuCollapsed, setMenuCollapsed] = useState<boolean>(false);
  const [zenMode, setZenMode] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState<boolean>(false);

  const isNightUi = timeHour >= 18.2 || timeHour < 6.4;
  const lightsActive = timeHour >= 17.5 || timeHour < 6.8;

  const groupedZones = useMemo(() => {
    const order = (Object.keys(ZONE_META) as ZoneId[]).sort(
      (a, b) => ZONE_META[a].order - ZONE_META[b].order,
    );
    return order.map((zoneKey) => ({
      zone: zoneKey,
      meta: ZONE_META[zoneKey],
      items: CAMPUS_LOCATIONS.filter((loc) => loc.zone === zoneKey),
    }));
  }, []);

  const selectedLocation: CampusLocation | null = useMemo(() => {
    if (!selectedId) return null;
    return CAMPUS_LOCATIONS.find((l) => l.id === selectedId) ?? null;
  }, [selectedId]);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const engine = new SchoolMapEngine(container, {
      onSelectLocation: (locId) => {
        setSelectedId(locId);
      },
      onWebGLContextLost: () => {
        setContextLost(true);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleSelectLocation = useCallback((locId: string) => {
    setSelectedId(locId);
    engineRef.current?.flyToLocation(locId);
  }, []);

  const handleOverview = useCallback(() => {
    setSelectedId(null);
    engineRef.current?.flyToOverview();
  }, []);

  const handleTimeChange = useCallback((hour: number) => {
    setTimeHour(hour);
    engineRef.current?.setTimeOfDay(hour);
  }, []);

  const handleStepLocation = useCallback(
    (delta: number) => {
      const idx = selectedId
        ? CAMPUS_LOCATIONS.findIndex((l) => l.id === selectedId)
        : -1;
      const nextIdx =
        idx === -1
          ? 0
          : (idx + delta + CAMPUS_LOCATIONS.length) % CAMPUS_LOCATIONS.length;
      handleSelectLocation(CAMPUS_LOCATIONS[nextIdx].id);
    },
    [selectedId, handleSelectLocation],
  );

  const surfaceClass = isNightUi
    ? 'bg-slate-900/92 text-slate-100 border-slate-700/80 shadow-xl'
    : 'bg-white/94 text-slate-900 border-slate-200/90 shadow-lg';

  const mutedTextClass = isNightUi ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className="relative w-full h-full overflow-hidden bg-sky-200">
      {/* Isolated WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* WebGL Context Lost Graceful Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-6 text-center text-white">
          <div className="max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6">
            <h2 className="text-lg font-bold">ไม่สามารถแสดงผลกราฟิก 3 มิติได้ชั่วคราว</h2>
            <p className="mt-2 text-sm text-slate-300">
              เบราว์เซอร์หยุดการเชื่อมต่อ WebGL กรุณารีโหลดหน้าเว็บเพื่อกลับมาใช้งานแผนที่ 3 มิติ
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
            >
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      )}

      {/* Floating 3D Thai Building Labels */}
      <div
        className={`pointer-events-none absolute inset-0 z-10 overflow-hidden transition-opacity duration-200 ${
          showLabels ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {CAMPUS_LOCATIONS.map((loc) => {
          const isActive = selectedId === loc.id;
          return (
            <button
              key={loc.id}
              type="button"
              ref={(el) => engineRef.current?.registerLabelElement(loc.id, el)}
              onClick={() => handleSelectLocation(loc.id)}
              style={{ opacity: 0 }}
              className={`absolute top-0 left-0 flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                isActive
                  ? 'z-20 border-amber-400 bg-blue-600 text-white shadow-md'
                  : isNightUi
                    ? 'border-slate-600/90 bg-slate-900/92 text-slate-100 hover:border-amber-400 hover:bg-amber-500 hover:text-slate-950 shadow-md'
                    : 'border-slate-300/90 bg-white/94 text-slate-900 hover:border-blue-500 hover:bg-blue-600 hover:text-white shadow-sm'
              }`}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: loc.accentHex }}
              />
              <span>{loc.name}</span>
            </button>
          );
        })}
      </div>

      {/* Top Header Strip */}
      <header className="pointer-events-none absolute top-3.5 right-3.5 left-3.5 z-20 flex items-center justify-between gap-3">
        <div
          className={`pointer-events-auto flex items-center gap-3 rounded-2xl border px-4 py-2.5 transition-colors duration-200 ${surfaceClass}`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950">
            <Compass className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold leading-tight sm:text-base">
              โรงเรียนศรีสุนทรสีลวิสุทธิ์
            </h1>
            <p className={`truncate text-xs ${mutedTextClass}`}>
              แผนที่ 3 มิติ วัดล้อมแรด · อ.เถิน จ.ลำปาง
            </p>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={handleOverview}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${surfaceClass} hover:border-blue-500`}
            title="กลับสู่มุมมองภาพรวมทั้งหมด"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">ภาพรวมทั้งหมด</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${surfaceClass} hover:border-blue-500`}
            title="แสดงหรือซ่อนป้ายชื่ออาคารบนแผนที่"
          >
            {showLabels ? (
              <Eye className="h-3.5 w-3.5" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">
              {showLabels ? 'ซ่อนป้ายชื่อ' : 'แสดงป้ายชื่อ'}
            </span>
          </button>

          <button
            type="button"
            onClick={downloadStandaloneSingleHtml}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shadow-md transition-colors duration-150 hover:bg-blue-500"
            title="ดาวน์โหลดเป็นไฟล์ HTML เดี่ยวสำหรับเปิดใช้งานแบบออฟไลน์"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">ดาวน์โหลด HTML เดี่ยว</span>
          </button>

          <button
            type="button"
            onClick={() => setZenMode((v) => !v)}
            className={`rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${surfaceClass}`}
          >
            {zenMode ? 'แสดงเมนู' : 'ซ่อนเมนู'}
          </button>
        </div>
      </header>

      {/* Left Zone & Building Navigation Menu */}
      {!zenMode && (
        <aside
          className={`pointer-events-auto absolute top-20 left-3.5 z-20 flex max-h-[calc(100vh-6.25rem)] flex-col rounded-2xl border transition-all duration-200 ${surfaceClass} ${
            menuCollapsed ? 'w-12 p-2' : 'w-60 sm:w-64 p-3'
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-2">
            {!menuCollapsed && (
              <div className="flex items-center gap-2 px-1">
                <MapPin className="h-4 w-4 text-blue-500" />
                <span className="text-xs font-bold tracking-tight">
                  เลือกดูอาคารสถานที่ ({CAMPUS_LOCATIONS.length})
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setMenuCollapsed((v) => !v)}
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                isNightUi ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
              }`}
              aria-label={menuCollapsed ? 'ขยายเมนูอาคาร' : 'ย่อเมนูอาคาร'}
            >
              {menuCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </div>

          {!menuCollapsed && (
            <div className="custom-scrollbar flex-1 space-y-3 overflow-y-auto pr-1">
              {groupedZones.map((group) => (
                <div key={group.zone}>
                  <div
                    className={`mb-1 flex items-center gap-1.5 px-2 text-[11px] font-semibold ${mutedTextClass}`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: group.meta.badgeHex }}
                    />
                    <span>{group.meta.label}</span>
                  </div>
                  <div className="space-y-0.5">
                    {group.items.map((loc) => {
                      const active = selectedId === loc.id;
                      return (
                        <button
                          key={loc.id}
                          type="button"
                          onClick={() => handleSelectLocation(loc.id)}
                          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[13px] transition-colors duration-150 ${
                            active
                              ? 'bg-blue-600 font-semibold text-white'
                              : isNightUi
                                ? 'text-slate-200 hover:bg-slate-800'
                                : 'text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span className="truncate">{loc.name}</span>
                          <ChevronRight
                            className={`h-3.5 w-3.5 shrink-0 ${
                              active ? 'text-white' : 'opacity-40'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      )}

      {/* Right Day / Night Time Control Panel */}
      {!zenMode && (
        <aside
          className={`pointer-events-auto absolute top-20 right-3.5 z-20 w-52 sm:w-56 rounded-2xl border p-3.5 transition-colors duration-200 ${surfaceClass}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">ช่วงเวลา</span>
            <span className="text-xs font-bold tabular-nums text-amber-500">
              {formatHourThai(timeHour)}
            </span>
          </div>

          {/* Quick Day / Night Switch */}
          <div
            className={`mt-2.5 grid grid-cols-2 gap-1 rounded-xl p-1 ${
              isNightUi ? 'bg-slate-800' : 'bg-slate-100'
            }`}
          >
            <button
              type="button"
              onClick={() => handleTimeChange(11.0)}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                !isNightUi
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sun className="h-3.5 w-3.5 text-amber-500" />
              <span>กลางวัน</span>
            </button>
            <button
              type="button"
              onClick={() => handleTimeChange(20.5)}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                isNightUi
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Moon className="h-3.5 w-3.5 text-amber-300" />
              <span>กลางคืน</span>
            </button>
          </div>

          {/* Continuous Time Slider */}
          <div className="mt-3">
            <input
              type="range"
              min={6}
              max={23.5}
              step={0.25}
              value={timeHour}
              onChange={(e) => handleTimeChange(parseFloat(e.target.value))}
              aria-label="ปรับเวลา กลางวันและกลางคืน"
              className="time-slider w-full"
              style={{
                background:
                  'linear-gradient(90deg, #fb923c 0%, #38bdf8 30%, #f59e0b 65%, #1e1b4b 100%)',
                borderRadius: '9999px',
                height: '8px',
              }}
            />
          </div>

          {/* 4 Quick Presets */}
          <div className="mt-2.5 grid grid-cols-4 gap-1">
            {[
              { label: 'เช้า', hour: 7.5, Icon: Sunrise },
              { label: 'เที่ยง', hour: 12.5, Icon: Sun },
              { label: 'เย็น', hour: 17.75, Icon: Sunset },
              { label: 'ค่ำ', hour: 21.0, Icon: Moon },
            ].map(({ label, hour, Icon }) => (
              <button
                key={label}
                type="button"
                onClick={() => handleTimeChange(hour)}
                className={`flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium transition-colors ${
                  Math.abs(timeHour - hour) < 0.75
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : isNightUi
                      ? 'bg-slate-800/80 text-slate-300 hover:bg-slate-800'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div
            className={`mt-2.5 flex items-center gap-1.5 text-[11px] ${
              lightsActive ? 'text-amber-500 font-medium' : mutedTextClass
            }`}
          >
            <LampFloor className="h-3.5 w-3.5 shrink-0" />
            <span>
              {lightsActive
                ? 'ไฟในอาคารและไฟถนนสว่างแล้ว'
                : 'แสงธรรมชาติ (ปิดไฟส่องสว่าง)'}
            </span>
          </div>
        </aside>
      )}

      {/* Selected Building Detail Card (Bottom Center) */}
      {selectedLocation && !zenMode && (
        <div
          className={`pointer-events-auto absolute bottom-4 left-1/2 z-20 w-[min(460px,92vw)] -translate-x-1/2 rounded-2xl border p-4 transition-colors duration-200 ${surfaceClass}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className={`flex items-center gap-2 text-xs font-medium ${mutedTextClass}`}>
                <span>{selectedLocation.zoneLabel}</span>
                <span aria-hidden="true">·</span>
                <span>โรงเรียนศรีสุนทรสีลวิสุทธิ์</span>
              </div>
              <h2 className="mt-0.5 text-base font-bold">{selectedLocation.name}</h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className={`rounded-lg p-1 transition-colors ${
                isNightUi ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
              }`}
              aria-label="ปิดหน้าต่างข้อมูลอาคาร"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className={`mt-1.5 text-xs leading-relaxed ${isNightUi ? 'text-slate-300' : 'text-slate-600'}`}>
            {selectedLocation.description}
          </p>
          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleStepLocation(-1)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  isNightUi
                    ? 'border-slate-700 hover:bg-slate-800'
                    : 'border-slate-200 hover:bg-slate-100'
                }`}
              >
                ก่อนหน้า
              </button>
              <button
                type="button"
                onClick={() => handleStepLocation(1)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  isNightUi
                    ? 'border-slate-700 hover:bg-slate-800'
                    : 'border-slate-200 hover:bg-slate-100'
                }`}
              >
                ถัดไป
              </button>
            </div>
            <button
              type="button"
              onClick={handleOverview}
              className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
            >
              กลับมุมมองรวม
            </button>
          </div>
        </div>
      )}

      {/* Quiet Camera Controls Hint */}
      {!selectedLocation && !zenMode && (
        <div
          className={`pointer-events-none absolute bottom-3.5 left-1/2 z-10 -translate-x-1/2 rounded-xl border px-3.5 py-1.5 text-[11px] font-medium whitespace-nowrap ${surfaceClass}`}
        >
          ลากเพื่อหมุน 360° · เลื่อนลูกกลิ้งเพื่อซูม · คลิกขวาเพื่อเลื่อน · คลิกป้ายชื่อเพื่อซูมดูอาคาร
        </div>
      )}
    </div>
  );
}
