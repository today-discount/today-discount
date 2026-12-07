import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabInset, Spacing } from '@/constants/theme';

type SimpleScreenProps = {
  title: string;
};

/**
 * 제목 하나만 보이는 간단한 빈 화면.
 * 다크모드 여부와 상관없이 항상 밝은 배경 + 크고 읽기 쉬운 글자로 보입니다.
 */
export function SimpleScreen({ title }: SimpleScreenProps) {
  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  safeArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingBottom: BottomTabInset,
  },
  title: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '700',
    color: '#111111',
    textAlign: 'center',
  },
});
