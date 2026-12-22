import { useCallback, useEffect, useRef, useState } from 'react';
import { isInCampus } from './campusBounds';

export interface UserLocation {
  latitude: number;
  longitude: number;
  /** GPS 精確度（公尺，約 68% 信心半徑） */
  accuracy: number;
  /** 面向（度，由正北順時針）；沒有指南針也沒在移動時為 null */
  heading: number | null;
}

export type UserLocationStatus =
  'off' | 'locating' | 'on' | 'outside' | 'denied' | 'unavailable' | 'unsupported';

interface OrientationEventWithCompass extends DeviceOrientationEvent {
  /** iOS Safari：相對於磁北、以裝置頂端為準的方位角 */
  webkitCompassHeading?: number;
}

type OrientationPermission = { requestPermission?: () => Promise<'granted' | 'denied'> };

const screenAngle = () => (typeof screen !== 'undefined' ? (screen.orientation?.angle ?? 0) : 0);
const norm = (deg: number) => ((deg % 360) + 360) % 360;
/** 兩個角度差（0–180） */
const angleDiff = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/**
 * 「我的位置」：持續追蹤 GPS，只有在校園範圍內才回傳位置。
 * 面向優先用手機指南針（iOS 要在點按時取得權限），沒有指南針時改用移動方向。
 * 位置只留在瀏覽器，不會送到後端。
 */
export function useUserLocation() {
  const [status, setStatus] = useState<UserLocationStatus>('off');
  const [location, setLocation] = useState<UserLocation | null>(null);
  const watchRef = useRef<number | null>(null);
  const compassRef = useRef<number | null>(null);
  const lastFixRef = useRef<Omit<UserLocation, 'heading'> & { gpsHeading: number | null }>(null);
  const stopOrientationRef = useRef<(() => void) | null>(null);

  const publish = useCallback(() => {
    const fix = lastFixRef.current;
    if (!fix || !isInCampus(fix.latitude, fix.longitude)) return;
    const heading = compassRef.current ?? fix.gpsHeading;
    setLocation((prev) => {
      if (
        prev &&
        prev.latitude === fix.latitude &&
        prev.longitude === fix.longitude &&
        prev.accuracy === fix.accuracy &&
        (prev.heading === heading ||
          (prev.heading !== null && heading !== null && angleDiff(prev.heading, heading) < 3))
      )
        return prev;
      return {
        latitude: fix.latitude,
        longitude: fix.longitude,
        accuracy: fix.accuracy,
        heading,
      };
    });
  }, []);

  const startOrientation = useCallback(async () => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
    let lastSent = 0;
    const onOrientation = (event: Event) => {
      const e = event as OrientationEventWithCompass;
      let heading: number | null = null;
      if (typeof e.webkitCompassHeading === 'number' && e.webkitCompassHeading >= 0) {
        heading = norm(e.webkitCompassHeading + screenAngle());
      } else if (e.absolute && typeof e.alpha === 'number') {
        heading = norm(360 - e.alpha + screenAngle());
      }
      if (heading === null) return;
      const now = performance.now();
      const prev = compassRef.current;
      compassRef.current = heading;
      // 指南針每秒觸發數十次，轉超過 3 度、或隔 0.15 秒才更新畫面
      if (prev !== null && angleDiff(prev, heading) < 3 && now - lastSent < 150) return;
      lastSent = now;
      publish();
    };
    // Android Chrome 的 deviceorientation 是相對方向，要用 deviceorientationabsolute 才是對北
    const type =
      'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
    window.addEventListener(type, onOrientation);
    stopOrientationRef.current = () => window.removeEventListener(type, onOrientation);
    // iOS 13+ 要先取得權限才會有事件，且必須在使用者點按的同一個事件裡詢問；
    // 不給權限就只是收不到事件，改用移動方向
    const ctor = DeviceOrientationEvent as unknown as OrientationPermission;
    if (typeof ctor.requestPermission === 'function') {
      try {
        await ctor.requestPermission();
      } catch {
        /* 沒有指南針權限 */
      }
    }
  }, [publish]);

  const stop = useCallback(() => {
    if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
    watchRef.current = null;
    stopOrientationRef.current?.();
    stopOrientationRef.current = null;
    compassRef.current = null;
    lastFixRef.current = null;
    setLocation(null);
    setStatus('off');
  }, []);

  /** 要在點按事件裡呼叫（iOS 的指南針權限只能在使用者操作時詢問） */
  const start = useCallback(() => {
    if (watchRef.current !== null) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation || !window.isSecureContext) {
      setStatus('unsupported');
      return;
    }
    setStatus('locating');
    void startOrientation();
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy, heading, speed } = pos.coords;
        // 走動時 GPS 才有可信的行進方向
        const moving = speed !== null && speed > 0.6;
        const gpsHeading =
          moving && heading !== null && Number.isFinite(heading)
            ? heading
            : (lastFixRef.current?.gpsHeading ?? null);
        lastFixRef.current = { latitude, longitude, accuracy, gpsHeading };
        if (isInCampus(latitude, longitude)) {
          setStatus('on');
          publish();
        } else {
          setStatus('outside');
          setLocation(null);
        }
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          stop();
          setStatus('denied');
        } else if (!lastFixRef.current) {
          setStatus('unavailable');
        }
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );
  }, [publish, startOrientation, stop]);

  useEffect(
    () => () => {
      if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
      stopOrientationRef.current?.();
    },
    [],
  );

  return { status, location, start, stop };
}

/** 狀態提示文字；'on' 與 'off' 不需要提示 */
export function userLocationMessage(status: UserLocationStatus): string | null {
  switch (status) {
    case 'locating':
      return '正在取得你的位置…';
    case 'outside':
      return '你目前不在校園範圍內，進入校園後會自動顯示位置。';
    case 'denied':
      return '沒有定位權限：請在瀏覽器設定允許此網站取得位置。';
    case 'unavailable':
      return '暫時無法取得位置，請確認已開啟定位服務。';
    case 'unsupported':
      return '這個瀏覽器無法定位（需要 HTTPS 連線）。';
    default:
      return null;
  }
}
