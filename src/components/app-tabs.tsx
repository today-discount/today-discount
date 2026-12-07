import { NativeTabs } from 'expo-router/native-tabs';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';

/**
 * 하단 탭 바 색상.
 * - selected: 선택된 탭 (진한 파란색)
 * - unselected: 선택되지 않은 탭 (회색, 배경 대비 4.5:1 이상으로 읽기 쉬움)
 * - indicator: 안드로이드에서 선택된 아이콘 뒤에 깔리는 둥근 배경
 */
const TabBarColors = {
  light: { selected: '#0B57D0', unselected: '#5F6368', indicator: '#D3E3FD' },
  dark: { selected: '#A8C7FA', unselected: '#BDC1C6', indicator: '#0842A0' },
} as const;

const TAB_LABEL_FONT_SIZE = 14;

export default function AppTabs() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const tabColors = TabBarColors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <NativeTabs
      backgroundColor={colors.background}
      // 안드로이드: 탭이 4개 이상이면 기본값은 선택된 탭 글자만 보여주므로, 항상 모두 보이게 설정
      labelVisibilityMode="labeled"
      indicatorColor={tabColors.indicator}
      tintColor={tabColors.selected}
      iconColor={{ default: tabColors.unselected, selected: tabColors.selected }}
      labelStyle={{
        default: {
          color: tabColors.unselected,
          fontSize: TAB_LABEL_FONT_SIZE,
          fontWeight: '600',
        },
        selected: {
          color: tabColors.selected,
          fontSize: TAB_LABEL_FONT_SIZE,
          fontWeight: '700',
        },
      }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>홈</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="discount">
        <NativeTabs.Trigger.Label>할인</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="tag.fill" md="sell" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="new-menu">
        <NativeTabs.Trigger.Label>신메뉴</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="sparkles" md="new_releases" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="search">
        <NativeTabs.Trigger.Label>검색</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="favorites">
        <NativeTabs.Trigger.Label>관심</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="heart.fill" md="favorite" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
