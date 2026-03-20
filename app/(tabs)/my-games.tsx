import { useCallback, useMemo, useState } from 'react'
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native'
import { router } from 'expo-router'
import { useFocusEffect } from '@react-navigation/native'

import { GameCard, type GameCardData } from '../../components/GameCard'
import { LoadingSkeleton } from '../../components/LoadingSkeleton'
import { supabase } from '../../lib/supabase'

type JoinedBookingRow = {
  games:
    | {
        id: string
        sport: string
        scheduled_at: string
        total_slots: number
        filled_slots: number
        price_per_player: number
        turfs: { name: string } | { name: string }[] | null
      }
    | {
        id: string
        sport: string
        scheduled_at: string
        total_slots: number
        filled_slots: number
        price_per_player: number
        turfs: { name: string } | { name: string }[] | null
      }[]
    | null
}

type HostingGameRow = {
  id: string
  sport: string
  scheduled_at: string
  total_slots: number
  filled_slots: number
  price_per_player: number
  turfs: { name: string } | { name: string }[] | null
}

export default function MyGamesScreen() {
  const [activeTab, setActiveTab] = useState<'Joined' | 'Hosting'>('Joined')
  const [joinedGames, setJoinedGames] = useState<GameCardData[]>([])
  const [hostingGames, setHostingGames] = useState<GameCardData[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchMyGames = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }
    setError(null)

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      setError(userError?.message ?? 'Please login to view your games.')
      setJoinedGames([])
      setHostingGames([])
      setLoading(false)
      setRefreshing(false)
      return
    }

    const [joinedRes, hostingRes] = await Promise.all([
      supabase
        .from('bookings')
        .select(
          'games(id, sport, scheduled_at, total_slots, filled_slots, price_per_player, turfs(name))'
        )
        .eq('player_id', user.id),
      supabase
        .from('games')
        .select(
          'id, sport, scheduled_at, total_slots, filled_slots, price_per_player, turfs(name)'
        )
        .eq('host_id', user.id)
        .order('scheduled_at', { ascending: true }),
    ])

    if (joinedRes.error || hostingRes.error) {
      setError(joinedRes.error?.message ?? hostingRes.error?.message ?? 'Failed to load games.')
      setJoinedGames([])
      setHostingGames([])
    } else {
      const mappedJoined = ((joinedRes.data ?? []) as JoinedBookingRow[])
        .map((booking) => {
          const gameData = Array.isArray(booking.games)
            ? booking.games[0]
            : booking.games
          if (!gameData) return null
          const turfObj = Array.isArray(gameData.turfs)
            ? gameData.turfs[0]
            : gameData.turfs
          return {
            id: gameData.id,
            sport: gameData.sport,
            scheduledAt: gameData.scheduled_at,
            totalSlots: gameData.total_slots,
            filledSlots: gameData.filled_slots,
            pricePerPlayer: gameData.price_per_player,
            turfName: turfObj?.name ?? 'Unknown Turf',
          } satisfies GameCardData
        })
        .filter((item): item is GameCardData => item !== null)

      const mappedHosting = ((hostingRes.data ?? []) as HostingGameRow[]).map(
        (gameData) => {
          const turfObj = Array.isArray(gameData.turfs)
            ? gameData.turfs[0]
            : gameData.turfs
          return {
            id: gameData.id,
            sport: gameData.sport,
            scheduledAt: gameData.scheduled_at,
            totalSlots: gameData.total_slots,
            filledSlots: gameData.filled_slots,
            pricePerPlayer: gameData.price_per_player,
            turfName: turfObj?.name ?? 'Unknown Turf',
          } satisfies GameCardData
        }
      )

      setJoinedGames(mappedJoined)
      setHostingGames(mappedHosting)
    }

    setLoading(false)
    setRefreshing(false)
  }, [])

  useFocusEffect(
    useCallback(() => {
      fetchMyGames()
    }, [fetchMyGames])
  )

  const currentData = useMemo(
    () => (activeTab === 'Joined' ? joinedGames : hostingGames),
    [activeTab, joinedGames, hostingGames]
  )

  return (
    <View className="flex-1 bg-[#0f0f0f] px-4 pt-4">
      <Text className="mb-1 text-2xl font-bold text-white">My Games</Text>
      <Text className="mb-4 text-sm text-zinc-400">
        Games you joined or host
      </Text>

      <View className="mb-4 flex-row rounded-xl border border-zinc-800 bg-zinc-900 p-1">
        {(['Joined', 'Hosting'] as const).map((tab) => {
          const active = tab === activeTab
          return (
            <Pressable
              key={tab}
              onPress={() => setActiveTab(tab)}
              className={`flex-1 rounded-lg py-2 ${active ? 'bg-emerald-950' : ''}`}
            >
              <Text
                className={`text-center text-sm font-semibold ${
                  active ? 'text-[#22c55e]' : 'text-zinc-300'
                }`}
              >
                {tab}
              </Text>
            </Pressable>
          )
        })}
      </View>

      {loading ? (
        <LoadingSkeleton count={3} />
      ) : error ? (
        <View className="rounded-xl border border-red-900 bg-red-950 p-4">
          <Text className="mb-2 text-sm text-red-300">{error}</Text>
          <Text
            className="text-sm font-semibold text-[#22c55e]"
            onPress={() => fetchMyGames()}
          >
            Retry
          </Text>
        </View>
      ) : (
        <FlatList
          data={currentData}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <GameCard game={item} onPress={(id) => router.push(`/game/${id}`)} />
          )}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchMyGames(true)}
              tintColor="#22c55e"
            />
          }
          ListEmptyComponent={
            <View className="mt-8 rounded-xl border border-zinc-800 bg-zinc-900 p-6">
              <Text className="text-center text-base text-zinc-300">
                {activeTab === 'Joined'
                  ? 'No joined games yet.'
                  : 'No hosted games yet.'}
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
