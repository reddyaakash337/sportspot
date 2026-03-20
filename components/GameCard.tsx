import { Pressable, Text, View } from 'react-native'

import { SlotBadge } from './SlotBadge'

export type GameCardData = {
  id: string
  sport: string
  scheduledAt: string
  totalSlots: number
  filledSlots: number
  pricePerPlayer: number
  turfName: string
}

type GameCardProps = {
  game: GameCardData
  onPress?: (gameId: string) => void
}

const sportEmoji: Record<string, string> = {
  Football: '⚽',
  Cricket: '🏏',
  Basketball: '🏀',
  Badminton: '🏸',
  Tennis: '🎾',
}

function formatGameDateIST(isoDate: string) {
  return new Date(isoDate).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

export function GameCard({ game, onPress }: GameCardProps) {
  const availableSlots = Math.max(game.totalSlots - game.filledSlots, 0)
  const dateText = formatGameDateIST(game.scheduledAt).replace(',', ' ·')

  return (
    <Pressable
      onPress={() => onPress?.(game.id)}
      className="mb-3 rounded-2xl border border-zinc-800 bg-zinc-900 p-4"
    >
      <View className="mb-2 flex-row items-center justify-between">
        <Text className="text-lg font-semibold text-white">
          {(sportEmoji[game.sport] ?? '🏅') + ' ' + game.sport}
        </Text>
        <Text className="text-base font-semibold text-[#22c55e]">
          ₹{game.pricePerPlayer}
        </Text>
      </View>

      <Text className="mb-1 text-sm text-zinc-300">{game.turfName}</Text>
      <Text className="mb-3 text-sm text-zinc-400">{dateText}</Text>

      <SlotBadge available={availableSlots} total={game.totalSlots} />
    </Pressable>
  )
}
