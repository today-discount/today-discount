import bundled from './events.json';

export type Category = 'pizza' | 'chicken' | 'burger';

export type EventItem = {
  title: string;
  /** YYYY-MM-DD, 모르면 null */
  start: string | null;
  /** YYYY-MM-DD, null 이면 종료일 없음(상시) */
  end: string | null;
  /** 해당 이벤트의 공식 페이지 */
  url: string;
  /** 이벤트 배너 이미지 주소, 없으면 null */
  image?: string | null;
  /** new: 신메뉴 소식, deal: 할인·혜택 (없으면 deal 로 취급) */
  kind?: 'new' | 'deal';
};

export type Brand = {
  id: string;
  name: string;
  category: Category;
  /** 브랜드 공식 이벤트 목록 페이지 */
  officialUrl: string;
  /** false 면 마지막 수집에 실패해서 이전 데이터를 보여주는 중 */
  ok: boolean;
  events: EventItem[];
};

export type EventsData = {
  /** ISO 시각 */
  updatedAt: string;
  brands: Brand[];
};

/**
 * 매일 GitHub Actions 가 갱신하는 events.json 의 공개 주소.
 * 저장소를 GitHub 에 올린 뒤 아래에 raw 주소를 넣으면 앱이 항상 최신 파일을 읽습니다.
 * 예: https://raw.githubusercontent.com/<아이디>/<저장소>/main/src/data/events.json
 * 비워 두면 앱에 들어 있는 파일만 사용합니다.
 */
export const EVENTS_URL =
  'https://raw.githubusercontent.com/today-discount/today-discount/main/src/data/events.json';

export const bundledEvents = bundled as EventsData;

/** 원격 파일을 가져오고, 실패하면 앱에 들어 있는 파일을 사용합니다. */
export async function loadEvents(): Promise<EventsData> {
  if (!EVENTS_URL) return bundledEvents;
  try {
    // 폰이 예전 파일을 저장해 두고 다시 쓰지 않도록 항상 새로 받는다.
    const res = await fetch(EVENTS_URL, { cache: 'no-store', headers: { 'Cache-Control': 'no-cache' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as EventsData;
    if (!Array.isArray(data.brands)) throw new Error('형식 오류');
    return data;
  } catch {
    return bundledEvents;
  }
}
