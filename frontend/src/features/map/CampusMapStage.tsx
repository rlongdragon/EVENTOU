import { useCallback, useEffect, useRef, useState } from 'react';
import type L from 'leaflet';
import { Campus3DView } from './Campus3DView';
import { MapView, type MapMarker } from './MapView';
import { categoryGlyph } from '../../shared/eventCategories';
import { useUserLocation, userLocationMessage } from './useUserLocation';
import './campusMapStage.css';

import type { MapMode } from './MapModeToggle';

interface CampusMapStageProps {
  mode: MapMode;
  /** 平面地圖的資料；活動還沒載入時為 null，只顯示立體模型 */
  map2d: {
    markers: MapMarker[];
    ariaLabel: string;
    emptyCenter?: { latitude: number; longitude: number };
  } | null;
  /** 3D 模型頁網址，可帶 ?select= 聚焦某個場地；預設全景 */
  src3d?: string;
  title3d?: string;
  /** 嵌在活動頁等較小的區塊時用較矮的高度 */
  compact?: boolean;
  /** 第一次切到立體才載入 3D 模型，載入完再播過場 */
  lazy3d?: boolean;
}

const FADE_MS = 600;

type Reply = { type: string; lat?: number; lng?: number; zoom?: number };

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function isPositioned(map: L.Map): boolean {
  try {
    map.getCenter();
    return true;
  } catch {
    return false;
  }
}

/**
 * 立體模型與平面地圖疊在同一個框裡，切換時兩邊先對齊同一個位置再淡入淡出：
 * - 平面 → 立體：3D 先停在與平面地圖重疊的俯視、近平行投影畫面，淡入後才慢慢變成透視、傾斜成立體視角。
 * - 立體 → 平面：3D 先轉回北方朝上的俯視並收成近平行投影，平面地圖對到同一點後再淡入。
 * 兩邊透過 postMessage 溝通（3D 模型在同源的 iframe 裡）。
 */
export function CampusMapStage({
  mode,
  map2d,
  src3d,
  title3d = '3D 校園模型',
  compact = false,
  lazy3d = false,
}: CampusMapStageProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const leafletRef = useRef<L.Map | null>(null);
  const waitersRef = useRef(new Map<string, (reply: Reply) => void>());
  const [shown, setShown] = useState<MapMode>(mode);
  const shownRef = useRef<MapMode>(mode);
  // 3D 模型每次載入完成就加一，用來重送活動標記
  const [frameLoads, setFrameLoads] = useState(0);
  // lazy3d：切到立體過一次之後才放進 iframe，之後保留，再切換就不用重新載入
  const [wanted3d, setWanted3d] = useState(mode === '3d');
  if (mode === '3d' && !wanted3d) setWanted3d(true);
  const mount3d = !lazy3d || wanted3d;

  const show = useCallback((next: MapMode) => {
    shownRef.current = next;
    setShown(next);
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== location.origin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      const reply = event.data as Reply | null;
      if (!reply || typeof reply.type !== 'string') return;
      if (reply.type === 'eventou:3d-loaded') setFrameLoads((n) => n + 1);
      const waiter = waitersRef.current.get(reply.type);
      if (waiter) {
        waitersRef.current.delete(reply.type);
        waiter(reply);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const waitFor = useCallback(
    (type: string, timeoutMs: number) =>
      new Promise<Reply | null>((resolve) => {
        const timer = setTimeout(() => {
          waitersRef.current.delete(type);
          resolve(null);
        }, timeoutMs);
        waitersRef.current.set(type, (reply) => {
          clearTimeout(timer);
          resolve(reply);
        });
      }),
    [],
  );

  useEffect(() => {
    if (mode === shownRef.current) return;
    let cancelled = false;

    const run = async () => {
      type FrameWindow = Window & { __ready?: boolean };
      let win = iframeRef.current?.contentWindow as FrameWindow | null;
      // 剛放進來的 3D 模型還在載入：等它好了再播過場
      if (mode === '3d' && lazy3d && !win?.__ready) {
        await waitFor('eventou:3d-loaded', 20000);
        if (cancelled) return;
        win = iframeRef.current?.contentWindow as FrameWindow | null;
      }
      const map = leafletRef.current;
      // 3D 還沒載入、平面地圖還沒定位，或使用者偏好減少動態時，直接切換
      if (!win?.__ready || !map || !isPositioned(map) || prefersReducedMotion()) {
        show(mode);
        return;
      }

      if (mode === '3d') {
        const center = map.getCenter();
        const ready = waitFor('eventou:3d-ready', 5000);
        win.postMessage(
          { type: 'eventou:to-3d', lat: center.lat, lng: center.lng, zoom: map.getZoom() },
          location.origin,
        );
        await ready;
        if (cancelled) return;
        show('3d');
        await sleep(FADE_MS);
        if (cancelled) return;
        win.postMessage({ type: 'eventou:3d-begin' }, location.origin);
      } else {
        const ready = waitFor('eventou:2d-ready', 10000);
        win.postMessage({ type: 'eventou:to-2d' }, location.origin);
        const reply = await ready;
        if (cancelled) return;
        if (reply && [reply.lat, reply.lng, reply.zoom].every(Number.isFinite)) {
          map.invalidateSize();
          map.setView([reply.lat!, reply.lng!], reply.zoom!, { animate: false });
          // 等新位置的底圖畫出來再淡入
          await sleep(150);
          if (cancelled) return;
        }
        show('2d');
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [mode, show, waitFor, lazy3d]);

  // 立體模型被藏起來時通知它暫停繪製，省下整頁的 CPU／GPU
  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'eventou:visibility', visible: shown === '3d' },
      location.origin,
    );
  }, [shown]);

  // 把篩選後的活動傳給 3D 模型畫標記（與平面地圖同一份資料）
  const markers = map2d?.markers;
  useEffect(() => {
    const win = iframeRef.current?.contentWindow as (Window & { __ready?: boolean }) | null;
    if (!win?.__ready) return;
    const events = (markers ?? []).map((m) => ({
      id: m.id,
      lat: m.latitude,
      lng: m.longitude,
      title: m.label,
      category: m.category,
      categoryLabel: m.categoryLabel,
      glyph: categoryGlyph(m.category),
      details: m.details,
      href: m.href,
    }));
    win.postMessage({ type: 'eventou:events', events }, location.origin);
  }, [markers, frameLoads]);

  const onMapReady = useCallback((map: L.Map | null) => {
    leafletRef.current = map;
  }, []);

  // ---------- 我的位置 ----------
  const { status: locStatus, location: userLocation, start, stop } = useUserLocation();
  const locating = locStatus === 'locating' || locStatus === 'on' || locStatus === 'outside';
  // 第一次取得校內位置時把鏡頭移過去；之後再按一次「我的位置」也會移過去
  const [focusRequest, setFocusRequest] = useState(0);
  const focusedRequestRef = useRef(0);

  useEffect(() => {
    const win = iframeRef.current?.contentWindow as (Window & { __ready?: boolean }) | null;
    if (!win?.__ready) return;
    win.postMessage(
      {
        type: 'eventou:me',
        me: userLocation && {
          lat: userLocation.latitude,
          lng: userLocation.longitude,
          accuracy: userLocation.accuracy,
          heading: userLocation.heading,
        },
      },
      location.origin,
    );
  }, [userLocation, frameLoads]);

  useEffect(() => {
    if (!userLocation || focusRequest === focusedRequestRef.current) return;
    focusedRequestRef.current = focusRequest;
    if (shownRef.current === '3d') {
      iframeRef.current?.contentWindow?.postMessage({ type: 'eventou:me-focus' }, location.origin);
    } else {
      leafletRef.current?.setView([userLocation.latitude, userLocation.longitude], 18);
    }
  }, [userLocation, focusRequest]);

  const onLocateClick = () => {
    if (locStatus === 'on') {
      setFocusRequest((n) => n + 1);
      return;
    }
    if (locating) {
      stop();
      return;
    }
    start();
    setFocusRequest((n) => n + 1);
  };

  // ---------- 全螢幕 ----------
  // 優先用瀏覽器全螢幕；iPhone Safari 不支援元素全螢幕，改用鋪滿視窗的樣式
  const stageRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState<'off' | 'native' | 'fallback'>('off');

  useEffect(() => {
    const onChange = () => {
      setFullscreen((cur) => {
        if (document.fullscreenElement === stageRef.current) return 'native';
        return cur === 'native' ? 'off' : cur;
      });
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  useEffect(() => {
    if (fullscreen !== 'fallback') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen('off');
    };
    document.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [fullscreen]);

  // 尺寸變了，平面地圖要重新量測
  useEffect(() => {
    const timer = setTimeout(() => leafletRef.current?.invalidateSize(), 50);
    return () => clearTimeout(timer);
  }, [fullscreen]);

  const toggleFullscreen = () => {
    const stage = stageRef.current;
    if (!stage) return;
    if (fullscreen === 'native') {
      void document.exitFullscreen();
      return;
    }
    if (fullscreen === 'fallback') {
      setFullscreen('off');
      return;
    }
    if (document.fullscreenEnabled && stage.requestFullscreen) {
      stage.requestFullscreen().catch(() => setFullscreen('fallback'));
    } else {
      setFullscreen('fallback');
    }
  };

  const locMessage = userLocationMessage(locStatus);
  const stageClass = [
    'campus-map-stage',
    compact && 'campus-map-stage--compact',
    fullscreen !== 'off' && 'campus-map-stage--fullscreen',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={stageRef}
      className={stageClass}
      style={{ '--fade-ms': `${FADE_MS}ms` } as React.CSSProperties}
    >
      <div className="campus-map-layer" data-active={shown === '3d'} inert={shown !== '3d'}>
        {mount3d && <Campus3DView title={title3d} src={src3d} iframeRef={iframeRef} />}
      </div>
      <div className="campus-map-layer" data-active={shown === '2d'} inert={shown !== '2d'}>
        {map2d && <MapView {...map2d} onReady={onMapReady} userLocation={userLocation} />}
      </div>
      <div className="campus-map-tools">
        {locMessage && (
          <p className="campus-map-toast" role="status">
            {locMessage}
          </p>
        )}
        <div className="campus-map-tool-row">
          <button
            type="button"
            className="campus-map-tool"
            aria-pressed={locating}
            onClick={onLocateClick}
          >
            {locStatus === 'on' ? '移到我的位置' : locating ? '停止定位' : '我的位置'}
          </button>
          {locStatus === 'on' && (
            <button type="button" className="campus-map-tool" onClick={stop}>
              停止定位
            </button>
          )}
          <button
            type="button"
            className="campus-map-tool"
            aria-pressed={fullscreen !== 'off'}
            onClick={toggleFullscreen}
          >
            {fullscreen !== 'off' ? '結束全螢幕' : '全螢幕'}
          </button>
        </div>
      </div>
    </div>
  );
}
