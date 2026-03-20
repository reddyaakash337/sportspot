import { View, Text } from 'react-native'

type SlotBadgeProps = {
  available: number
  total: number
}

export function SlotBadge({ available, total }: SlotBadgeProps) {
  const ratio = total > 0 ? available / total : 0
  const toneClasses =
    ratio > 0.5
      ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
      : ratio > 0.2
        ? 'bg-amber-950 text-amber-300 border-amber-800'
        : 'bg-red-950 text-red-300 border-red-800'

  return (
    <View className={`rounded-full border px-3 py-1 ${toneClasses}`}>
      <Text className="text-xs font-semibold">
        {available} slots left ({total - available}/{total} filled)
      </Text>
    </View>
  )
}
