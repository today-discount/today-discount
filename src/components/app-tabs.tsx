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
        <NativeTabs.Trigger.Label>피자</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="fork.knife" md="local_pizza" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="chicken">
        <NativeTabs.Trigger.Label>치킨</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="bird.fill" md="set_meal" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="burger">
        <NativeTabs.Trigger.Label>햄버거</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="takeoutbag.and.cup.and.straw.fill" md="lunch_dining" />
      </NativeTabs.Trigger>

      {/* 이전 탭 화면(더 이상 쓰지 않음)은 탭 바에서 숨김 */}
      <NativeTabs.Trigger name="discount" hidden />
      <NativeTabs.Trigger name="new-menu" hidden />
      <NativeTabs.Trigger name="search" hidden />
      <NativeTabs.Trigger name="favorites" hidden />
    </NativeTabs>
  );
}
