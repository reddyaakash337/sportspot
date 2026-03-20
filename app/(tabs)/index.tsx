import { useCallback, useMemo, useState } from 'react'
import { FlatList, RefreshControl, Text, View } from 'react-native'
import { router } from 'expo-router'
import { useFocusEffect } from '@react-navigation/native'

import { GameCard, type GameCardData } from '../../components/GameCard'
import { LoadingSkeleton } from '../../components/LoadingSkeleton'
import { SportPicker } from '../../components/SportPicker'
import { supabase } from '../../lib/supabase'

type GameQueryRow = {
  id: string
  sport: string
  scheduled_at: string
  total_slots: number
  filled_slots: number
  price_per_player: number
  turfs: { name: string } | { name: string }[] | null
}

const FILTERS = ['All', 'Football', 'Cricket', 'Basketball', 'Badminton']

export default function BrowseGamesScreen() {
  const [games, setGames] = useState<GameCardData[]>([])
  const [selectedSport, setSelectedSport] = useState('All')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchGames = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }
    setError(null)

    const { data, error: queryError } = await supabase
      .from('games')
      .select(
        'id, sport, scheduled_at, total_slots, filled_slots, price_per_player, turfs(name)'
      )
      .eq('status', 'open')
      .order('scheduled_at', { ascending: true })

    if (queryError) {
      setError(queryError.message)
      setGames([])
    } else {
      const mapped = ((data ?? []) as GameQueryRow[]).map((game) => {
        const turfObj = Array.isArray(game.turfs) ? game.turfs[0] : game.turfs
        return {
          id: game.id,
          sport: game.sport,
          scheduledAt: game.scheduled_at,
          totalSlots: game.total_slots,
          filledSlots: game.filled_slots,
          pricePerPlayer: game.price_per_player,
          turfName: turfObj?.name ?? 'Unknown Turf',
        }
      })
      setGames(mapped)
    }

    setLoading(false)
    setRefreshing(false)
  }, [])

  useFocusEffect(
    useCallback(() => {
      fetchGames()
    }, [fetchGames])
  )

  const filteredGames = useMemo(() => {
    if (selectedSport === 'All') {
      return games
    }
    return games.filter((g) => g.sport === selectedSport)
  }, [games, selectedSport])

  return (
    <View className="flex-1 bg-[#0f0f0f] px-4 pt-4">
      <Text className="mb-1 text-2xl font-bold text-white">Browse Games</Text>
      <Text className="mb-4 text-sm text-zinc-400">
        Find and join nearby pickup matches
      </Text>

      <SportPicker
        options={FILTERS}
        selected={selectedSport}
        onSelect={setSelectedSport}
      />

      {loading ? (
        <LoadingSkeleton count={4} />
      ) : error ? (
        <View className="rounded-xl border border-red-900 bg-red-950 p-4">
          <Text className="mb-2 text-sm text-red-300">{error}</Text>
          <Text
            className="text-sm font-semibold text-[#22c55e]"
            onPress={() => fetchGames()}
          >
            Retry
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredGames}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <GameCard
              game={item}
              onPress={(id) => router.push(`/game/${id}`)}
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchGames(true)}
              tintColor="#22c55e"
            />
          }
          ListEmptyComponent={
            <View className="mt-8 rounded-xl border border-zinc-800 bg-zinc-900 p-6">
              <Text className="text-center text-base text-zinc-300">
                No games found
              </Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
        />
      )}
    </View>
  )
}
