import { ActivityIndicator, View } from 'react-native'

type LoadingSkeletonProps = {
  count?: number
}

export function LoadingSkeleton({ count = 3 }: LoadingSkeletonProps) {
  return (
    <View>
      <View className="mb-3 flex-row items-center">
        <ActivityIndicator color="#22c55e" />
      </View>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          className="mb-3 h-32 rounded-2xl border border-zinc-800 bg-zinc-900"
        />
      ))}
    </View>
  )
}
