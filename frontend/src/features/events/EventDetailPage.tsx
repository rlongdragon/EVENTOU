import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { EventCalendarSection } from '../calendars/EventCalendarSection';
import type { EventDetail } from './api';
import { fetchEvent, recordOutboundClick } from './api';
import { useAuth } from '../auth/AuthContext';
import { DEFAULT_PHOTOS } from './defaultPhotos';
import { pickEventImages } from './eventImage';
import { EventLocationMap } from './EventLocationMap';
import { EventComments } from './EventComments';
import { EventRating } from './EventRating';
import { formatEventTime } from './eventTime';
import { splitLinks } from './linkify';
import { ShareEventButton } from './ShareEventButton';

type LoadState =
  | { status: 'loading' }
  | { status: 'not_found' }
  | { status: 'error'; message: string }
  | { status: 'ok'; event: EventDetail };

export function EventDetailPage() {
  const { eventId = '' } = useParams();
  const { user } = useAuth();
  // 記錄是哪個 eventId 的結果，切換活動時直接視為載入中
  const [result, setResult] = useState<{ eventId: string; state: LoadState } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchEvent(eventId, controller.signal)
      .then((event) =>
        setResult({
          eventId,
          state: event ? { status: 'ok', event } : { status: 'not_found' },
        }),
      )
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResult({ eventId, state: { status: 'error', message: String(error) } });
      });
    return () => controller.abort();
  }, [eventId]);

  const state: LoadState = result?.eventId === eventId ? result.state : { status: 'loading' };

  if (state.status === 'loading') return <p>載入中…</p>;
  if (state.status === 'error') return <p role="alert">無法載入活動：{state.message}</p>;
  if (state.status === 'not_found') {
    return (
      <section>
        <h1>404：找不到這個活動</h1>
        <p>活動可能不存在或已移除。</p>
        <Link to="/">回到活動列表</Link>
      </section>
    );
  }

  const { event } = state;
  // 主圖：活動有自己的圖就用原圖，沒有就依 id 固定挑一張預設圖
  const [photo] = pickEventImages([event], DEFAULT_PHOTOS);
  // #108 登入的使用者點報名或原始公告連結時記為行為；訪客不記錄
  const trackOutbound = () => {
    if (user) recordOutboundClick(event.id);
  };

  return (
    <>
      <h1 className="event-title">
        <span className="hero-title-line">
          <span>{event.title}</span>
        </span>
      </h1>
      <dl className="event-meta">
        <div>
          <dt>時間</dt>
          <dd>{formatEventTime(event)}</dd>
        </div>
        <div>
          <dt>地點</dt>
          <dd>{event.location ?? '未提供'}</dd>
        </div>
        <div>
          <dt>類別</dt>
          <dd>{[event.categoryLabel, ...event.topics.map((topic) => topic.label)].join(' · ')}</dd>
        </div>
        <div>
          <dt>對象</dt>
          <dd>
            {event.audiences.length
              ? event.audiences.map((audience) => audience.label).join('、')
              : '未註明'}
          </dd>
        </div>
        <div>
          <dt>主辦單位</dt>
          <dd>{event.organizer ?? '未提供'}</dd>
        </div>
      </dl>
      <figure className="event-photo" aria-hidden="true">
        <img src={photo.src} alt="" />
        {photo.place && <figcaption className="label">{photo.place}</figcaption>}
      </figure>
      {event.summary && <p className="event-summary">{event.summary}</p>}
      <section>
        <h2>活動說明</h2>
        <p className="event-description">
          {event.description
            ? splitLinks(event.description).map((segment, index) =>
                segment.type === 'link' ? (
                  <a
                    key={index}
                    href={segment.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={trackOutbound}
                  >
                    {segment.text}
                  </a>
                ) : (
                  segment.text
                ),
              )
            : '未提供'}
        </p>
      </section>
      <EventCalendarSection event={event} />
      <section>
        <h2>來源</h2>
        {/* US-20：跨來源的重複公告已合併成這一筆時，列出所有來源 */}
        {event.sources.length > 1 ? (
          <ul>
            {event.sources.map((source) => (
              <li key={source.originalUrl}>
                <a
                  href={source.originalUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={trackOutbound}
                >
                  {source.sourceName}的原始公告
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            <a href={event.originalUrl} target="_blank" rel="noreferrer" onClick={trackOutbound}>
              查看原始公告
            </a>
          </p>
        )}
      </section>
      <ShareEventButton eventId={event.id} />
      <EventLocationMap
        key={event.id}
        eventId={event.id}
        location={event.location}
        category={event.category}
      />
      <EventRating eventId={eventId} />
      <EventComments eventId={eventId} />
    </>
  );
}
