import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabInset, Spacing } from '@/constants/theme';
import {
  bundledEvents,
  loadEvents,
  type Brand,
  type Category,
  type EventItem,
  type EventsData,
} from '@/data/events';

const KST_OFFSET_MS = 9 * 3600e3;
/** 마감까지 이 일수 이하로 남으면 D-day 배지를 빨갛게 보여준다. */
const URGENT_DAYS = 3;

type Kind = 'new' | 'deal';
const KINDS: { key: Kind; label: string; icon: string }[] = [
  { key: 'deal', label: '할인', icon: '🏷️' },
  { key: 'new', label: '신메뉴', icon: '✨' },
];

function todayKst(): string {
  return new Date(Date.now() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400e3);
}

/** 2026-12-08 -> 12.08 */
const shortDate = (iso: string) => iso.slice(5).replace('-', '.');
/** 2026-12-08T13:30:00Z -> 2026.12.08 (한국 시간) */
function fullDateKst(iso: string): string {
  return new Date(Date.parse(iso) + KST_OFFSET_MS).toISOString().slice(0, 10).replaceAll('-', '.');
}

function periodText(e: EventItem): string {
  if (e.start && e.end) return `${shortDate(e.start)} ~ ${shortDate(e.end)}`;
  if (e.end) return `~ ${shortDate(e.end)}`;
  if (e.start) return `${shortDate(e.start)}부터 계속`;
  return '기간 정보 없음';
}

/** 마감까지 남은 일수. 종료일이 없으면 null. */
function daysLeft(e: EventItem): number | null {
  return e.end ? daysBetween(todayKst(), e.end) : null;
}

function badgeLabel(left: number | null): string {
  if (left === null) return '상시';
  if (left <= 0) return '오늘 마감';
  return `D-${left}`;
}

// 안드로이드에서 앱과 같은 작업(task)으로 열어, 뒤로가기를 누르면 바로 앱으로 돌아오게 한다.
const open = (url: string) => WebBrowser.openBrowserAsync(url, { createTask: false });

/** 브랜드별 대표 색. 새 브랜드는 기본색(회색)으로 나오며, 원하면 여기에 추가. */
const BRAND_COLORS: Record<string, string> = {
  dominos: '#0B5FB4',
  kyochon: '#C8741A',
  goobne: '#D9421C',
};
const brandColor = (id: string) => BRAND_COLORS[id] ?? '#444444';

type Entry = { brand: Brand; event: EventItem };

function EventCard({ entry }: { entry: Entry }) {
  const { brand, event } = entry;
  const left = daysLeft(event);
  const urgent = left !== null && left <= URGENT_DAYS;
  return (
    <Pressable
      onPress={() => open(event.url)}
      accessibilityRole="link"
      accessibilityLabel={`${brand.name}, ${event.title}, ${periodText(event)}. 공식 페이지 열기`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View>
        {event.image ? (
          <Image
            source={{ uri: event.image }}
            style={styles.banner}
            contentFit="cover"
            transition={150}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <View style={styles.banner} />
        )}
        <View style={[styles.brandTag, { backgroundColor: brandColor(brand.id) }]}>
          <Text style={styles.brandTagText}>{brand.name}</Text>
        </View>
        <View style={[styles.badge, urgent && styles.badgeUrgent]}>
          <Text style={[styles.badgeText, urgent && styles.badgeTextUrgent]}>{badgeLabel(left)}</Text>
        </View>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.eventTitle} numberOfLines={2}>
          {event.title}
        </Text>
        <Text style={styles.period}>{periodText(event)}</Text>
      </View>
    </Pressable>
  );
}

type Props = { title: string; category: Category };

export function EventsScreen({ title, category }: Props) {
  const [data, setData] = useState<EventsData>(bundledEvents);
  const [selected, setSelected] = useState<string>('all');
  const [kind, setKind] = useState<Kind>('deal');

  useEffect(() => {
    let alive = true;
    loadEvents().then((d) => alive && setData(d));
    return () => {
      alive = false;
    };
  }, []);

  const brands = useMemo(() => data.brands.filter((b) => b.category === category), [data, category]);
  const visible = selected === 'all' ? brands : brands.filter((b) => b.id === selected);

  const { entries, counts } = useMemo(() => {
    const all: Entry[] = visible.flatMap((brand) => brand.events.map((event) => ({ brand, event })));
    const kindOf = (e: Entry): Kind => e.event.kind ?? 'deal';
    // 끝나는 날이 가까운 순, 종료일 없는 이벤트는 맨 뒤
    const sorted = [...all].sort((a, b) => (a.event.end ?? '9999').localeCompare(b.event.end ?? '9999'));
    return {
      entries: sorted.filter((e) => kindOf(e) === kind),
      counts: { new: all.filter((e) => kindOf(e) === 'new').length, deal: all.filter((e) => kindOf(e) === 'deal').length },
    };
  }, [visible, kind]);

  const failed = brands.filter((b) => !b.ok);

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content} stickyHeaderIndices={[1]}>
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            <Text style={styles.updated}>마지막 갱신일 {fullDateKst(data.updatedAt)}</Text>
          </View>

          {/* 신메뉴/할인 전환 + 브랜드 선택 칩 (스크롤해도 위에 고정) */}
          <View style={styles.chipBar}>
            <View style={styles.segment}>
              {KINDS.map((k) => {
                const on = kind === k.key;
                return (
                  <Pressable
                    key={k.key}
                    onPress={() => setKind(k.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    style={[styles.segmentBtn, on && styles.segmentBtnOn]}>
                    <Text style={styles.segmentIcon}>{k.icon}</Text>
                    <Text style={[styles.segmentText, on && styles.segmentTextOn]}>
                      {k.label} {counts[k.key]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {brands.length > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {[{ id: 'all', name: '전체' }, ...brands].map((b) => {
                  const on = selected === b.id;
                  return (
                    <Pressable
                      key={b.id}
                      onPress={() => setSelected(b.id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      style={[styles.chip, on && styles.chipOn]}>
                      <Text style={[styles.chipText, on && styles.chipTextOn]}>{b.name}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}
          </View>

          <View style={styles.list}>
            {failed.length > 0 && (
              <Text style={styles.warn}>
                {failed.map((b) => b.name).join(', ')}: 오늘은 새 정보를 가져오지 못해 이전 정보를 보여드려요.
              </Text>
            )}

            {brands.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>준비 중이에요</Text>
                <Text style={styles.empty}>곧 {title} 브랜드가 추가될 예정이에요.</Text>
              </View>
            ) : entries.length === 0 ? (
              <Text style={styles.empty}>
                {kind === 'new' ? '새로 나온 메뉴 소식이 없어요.' : '진행 중인 할인이 없어요.'}
              </Text>
            ) : (
              entries.map((e) => <EventCard key={e.event.url} entry={e} />)
            )}

            {/* 공식 이벤트 목록 전체 보기 */}
            {visible.length > 0 && (
              <View style={styles.officialBox}>
                {visible.map((b) => (
                  <Pressable key={b.id} onPress={() => open(b.officialUrl)} accessibilityRole="link" hitSlop={6}>
                    <Text style={styles.link}>{b.name} 공식 이벤트 전체 보기 ›</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F4F6' },
  safeArea: { flex: 1 },
  content: {
    paddingBottom: BottomTabInset + Spacing.five,
    maxWidth: 800,
    width: '100%',
    alignSelf: 'center',
  },
  header: { paddingHorizontal: Spacing.three, paddingTop: Spacing.three, paddingBottom: Spacing.two, gap: 2 },
  title: { fontSize: 32, lineHeight: 40, fontWeight: '800', color: '#111111' },
  updated: { fontSize: 15, color: '#4A4A4A' },

  chipBar: { backgroundColor: '#F2F4F6', paddingVertical: Spacing.two, gap: Spacing.two },
  chips: { paddingHorizontal: Spacing.three, gap: Spacing.two },
  chip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D5D9DE',
  },
  chipOn: { backgroundColor: '#111111', borderColor: '#111111' },
  chipText: { fontSize: 16, fontWeight: '600', color: '#333333' },
  chipTextOn: { color: '#FFFFFF' },

  list: { paddingHorizontal: Spacing.three, gap: Spacing.three, paddingTop: Spacing.two },
  segment: {
    flexDirection: 'row',
    marginHorizontal: Spacing.three,
    backgroundColor: '#E3E6EA',
    borderRadius: 14,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 10,
  },
  segmentBtnOn: { backgroundColor: '#FFFFFF' },
  segmentIcon: { fontSize: 18 },
  segmentText: { fontSize: 17, fontWeight: '700', color: '#5F6368' },
  segmentTextOn: { color: '#111111' },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E1E4E8',
  },
  pressed: { opacity: 0.75 },
  banner: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#E9ECEF' },
  brandTag: {
    position: 'absolute',
    top: 10,
    left: 10,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  brandTagText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  badge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  badgeUrgent: { backgroundColor: '#D93025' },
  badgeText: { fontSize: 14, fontWeight: '800', color: '#222222' },
  badgeTextUrgent: { color: '#FFFFFF' },
  cardBody: { padding: Spacing.three, gap: 6 },
  eventTitle: { fontSize: 19, lineHeight: 27, fontWeight: '700', color: '#111111' },
  period: { fontSize: 15, color: '#555555' },

  officialBox: { gap: Spacing.three, paddingVertical: Spacing.three, alignItems: 'center' },
  link: { fontSize: 16, fontWeight: '600', color: '#0B57D0' },
  warn: { fontSize: 15, color: '#B3261E' },
  empty: { fontSize: 16, color: '#4A4A4A' },
  emptyBox: { gap: Spacing.two, paddingVertical: Spacing.five, alignItems: 'center' },
  emptyTitle: { fontSize: 22, fontWeight: '700', color: '#111111' },
});
