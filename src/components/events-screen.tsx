import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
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

/** 마감까지 남은 날짜를 눈에 띄는 배지로 보여준다. */
function deadline(e: EventItem): { label: string; urgent: boolean } | null {
  if (!e.end) return { label: '상시', urgent: false };
  const left = daysBetween(todayKst(), e.end);
  if (left < 0) return null;
  if (left === 0) return { label: '오늘 마감', urgent: true };
  return { label: `D-${left}`, urgent: left <= 3 };
}

const open = (url: string) => WebBrowser.openBrowserAsync(url);

function EventCard({ event }: { event: EventItem }) {
  const badge = deadline(event);
  return (
    <Pressable
      onPress={() => open(event.url)}
      accessibilityRole="link"
      accessibilityLabel={`${event.title}, ${periodText(event)}. 공식 페이지 열기`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.cardTop}>
        <Text style={styles.period}>{periodText(event)}</Text>
        {badge && (
          <View style={[styles.badge, badge.urgent && styles.badgeUrgent]}>
            <Text style={[styles.badgeText, badge.urgent && styles.badgeTextUrgent]}>{badge.label}</Text>
          </View>
        )}
      </View>
      <Text style={styles.eventTitle}>{event.title}</Text>
      <Text style={styles.link}>공식 페이지에서 보기 ›</Text>
    </Pressable>
  );
}

function BrandSection({ brand }: { brand: Brand }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.brandName} accessibilityRole="header">
          {brand.name}
        </Text>
        <Pressable onPress={() => open(brand.officialUrl)} hitSlop={8} accessibilityRole="link">
          <Text style={styles.link}>전체 보기 ›</Text>
        </Pressable>
      </View>
      {!brand.ok && (
        <Text style={styles.warn}>오늘은 새 정보를 가져오지 못해 이전 정보를 보여드려요.</Text>
      )}
      {brand.events.length === 0 ? (
        <Text style={styles.empty}>진행 중인 이벤트가 없어요.</Text>
      ) : (
        brand.events.map((e) => <EventCard key={e.url} event={e} />)
      )}
    </View>
  );
}

type Props = { title: string; category: Category };

export function EventsScreen({ title, category }: Props) {
  const [data, setData] = useState<EventsData>(bundledEvents);

  useEffect(() => {
    let alive = true;
    loadEvents().then((d) => alive && setData(d));
    return () => {
      alive = false;
    };
  }, []);

  const brands = data.brands.filter((b) => b.category === category);

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          <Text style={styles.updated}>마지막 갱신일 {fullDateKst(data.updatedAt)}</Text>

          {brands.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>준비 중이에요</Text>
              <Text style={styles.empty}>곧 {title} 브랜드가 추가될 예정이에요.</Text>
            </View>
          ) : (
            brands.map((b) => <BrandSection key={b.id} brand={b} />)
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  safeArea: { flex: 1 },
  content: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.five,
    gap: Spacing.four,
    maxWidth: 800,
    width: '100%',
    alignSelf: 'center',
  },
  title: { fontSize: 32, lineHeight: 40, fontWeight: '800', color: '#111111' },
  updated: { fontSize: 16, color: '#4A4A4A', marginTop: -Spacing.three },
  section: { gap: Spacing.two },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandName: { fontSize: 24, lineHeight: 32, fontWeight: '700', color: '#111111' },
  card: {
    backgroundColor: '#F4F6F8',
    borderRadius: 16,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  pressed: { opacity: 0.7 },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  period: { fontSize: 16, fontWeight: '600', color: '#333333' },
  badge: { backgroundColor: '#E1E4E8', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  badgeUrgent: { backgroundColor: '#D93025' },
  badgeText: { fontSize: 14, fontWeight: '700', color: '#333333' },
  badgeTextUrgent: { color: '#FFFFFF' },
  eventTitle: { fontSize: 19, lineHeight: 27, fontWeight: '700', color: '#111111' },
  link: { fontSize: 16, fontWeight: '600', color: '#0B57D0' },
  warn: { fontSize: 15, color: '#B3261E' },
  empty: { fontSize: 16, color: '#4A4A4A' },
  emptyBox: { gap: Spacing.two, paddingVertical: Spacing.five, alignItems: 'center' },
  emptyTitle: { fontSize: 22, fontWeight: '700', color: '#111111' },
});
