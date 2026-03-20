import { useCallback, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { useFocusEffect } from '@react-navigation/native'

import { LoadingSkeleton } from '../../components/LoadingSkeleton'
import { SlotBadge } from '../../components/SlotBadge'
import { openRazorpayCheckout } from '../../lib/razorpay'
import { supabase } from '../../lib/supabase'

type GameDetailRow = {
  id: string
  sport: string
  turf_id: string
  host_id: string
  scheduled_at: string
  total_slots: number
  filled_slots: number
  price_per_player: number
  status: 'open' | 'full' | 'cancelled' | 'completed'
  turfs:
    | {
        id: string
        name: string
        location: string
      }
    | {
        id: string
        name: string
        location: string
      }[]
    | null
  host:
    | {
        full_name: string | null
      }
    | {
        full_name: string | null
      }[]
    | null
}

type JoinedPlayerRow = {
  id: string
  player_id: string
  payment_status: 'pending' | 'paid' | 'refunded'
  profiles:
    | {
        full_name: string | null
      }
    | {
        full_name: string | null
      }[]
    | null
}

function formatDateIST(isoDate: string) {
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

export default function GameDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const gameId = id ?? ''
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [game, setGame] = useState<GameDetailRow | null>(null)
  const [joinedPlayers, setJoinedPlayers] = useState<JoinedPlayerRow[]>([])
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [currentUserPhone, setCurrentUserPhone] = useState('+910000000000')
  const [currentUserName, setCurrentUserName] = useState<string | undefined>()

  const fetchData = useCallback(
    async (isRefresh = false) => {
      if (!gameId) {
        setError('Invalid game id.')
        setLoading(false)
        return
      }

      if (isRefresh) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }
      setError(null)

      const [{ data: userData }, gameRes, bookingsRes] = await Promise.all([
        supabase.auth.getUser(),
        supabase
          .from('games')
          .select(
            'id, sport, turf_id, host_id, scheduled_at, total_slots, filled_slots, price_per_player, status, turfs(id, name, location), host:profiles!games_host_id_fkey(full_name)'
          )
          .eq('id', gameId)
          .single(),
        supabase
          .from('bookings')
          .select('id, player_id, payment_status, profiles(full_name)')
          .eq('game_id', gameId),
      ])

      const authedUser = userData.user
      setCurrentUserId(authedUser?.id ?? null)
      if (authedUser?.phone) setCurrentUserPhone(authedUser.phone)
      if (authedUser?.user_metadata?.full_name) {
        setCurrentUserName(authedUser.user_metadata.full_name as string)
      }

      if (gameRes.error) {
        setError(gameRes.error.message)
        setGame(null)
      } else {
        setGame(gameRes.data as GameDetailRow)
      }

      if (bookingsRes.error) {
        setError(bookingsRes.error.message)
        setJoinedPlayers([])
      } else {
        setJoinedPlayers((bookingsRes.data ?? []) as JoinedPlayerRow[])
      }

      setLoading(false)
      setRefreshing(false)
    },
    [gameId]
  )

  useFocusEffect(
    useCallback(() => {
      fetchData()
    }, [fetchData])
  )

  const isJoined = useMemo(() => {
    if (!currentUserId) return false
    return joinedPlayers.some((entry) => entry.player_id === currentUserId)
  }, [joinedPlayers, currentUserId])

  const isFull = useMemo(() => {
    if (!game) return false
    return game.filled_slots >= game.total_slots || game.status === 'full'
  }, [game])

  const availableSlots = useMemo(() => {
    if (!game) return 0
    return Math.max(game.total_slots - game.filled_slots, 0)
  }, [game])

  const handleJoin = async () => {
    if (!game || !currentUserId || joining || isJoined || isFull) return

    setJoining(true)
    setError(null)

    const joinRes = await supabase.rpc('join_game', {
      p_game_id: game.id,
      p_player_id: currentUserId,
    })

    if (joinRes.error) {
      setError(joinRes.error.message)
      setJoining(false)
      return
    }

    const turfObj = Array.isArray(game.turfs) ? game.turfs[0] : game.turfs
    let paymentResult: { razorpay_payment_id?: string } | null = null
    try {
      paymentResult = await openRazorpayCheckout({
        amountInRupees: game.price_per_player,
        description: `${game.sport} at ${turfObj?.name ?? 'Turf'}`,
        contactPhone: currentUserPhone,
        userName: currentUserName,
      })
    } catch (_checkoutError) {
      const cancelRes = await supabase.rpc('cancel_booking', {
        p_game_id: game.id,
        p_player_id: currentUserId,
      })

      if (cancelRes.error) {
        await supabase
          .from('bookings')
          .delete()
          .eq('game_id', game.id)
          .eq('player_id', currentUserId)
      }

      setError('Payment cancelled. Your booking was rolled back.')
      await fetchData()
      setJoining(false)
      return
    }

    const paymentId =
      (paymentResult as { razorpay_payment_id?: string } | null)
        ?.razorpay_payment_id ?? null

    const updateRes = await supabase
      .from('bookings')
      .update({
        payment_status: 'paid',
        payment_id: paymentId,
      })
      .eq('game_id', game.id)
      .eq('player_id', currentUserId)

    if (updateRes.error) {
      setError(updateRes.error.message)
    }

    await fetchData()
    setJoining(false)
  }

  return (
    <View className="flex-1 bg-[#0f0f0f]">
      {loading ? (
        <View className="px-4 pt-4">
          <LoadingSkeleton count={3} />
        </View>
      ) : error ? (
        <View className="px-4 pt-4">
          <View className="rounded-xl border border-red-900 bg-red-950 p-4">
            <Text className="mb-2 text-sm text-red-300">{error}</Text>
            <Text
              className="text-sm font-semibold text-[#22c55e]"
              onPress={() => fetchData()}
            >
              Retry
            </Text>
          </View>
        </View>
      ) : !game ? (
        <View className="px-4 pt-4">
          <Text className="text-zinc-300">Game not found.</Text>
        </View>
      ) : (
        <>
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => fetchData(true)}
                tintColor="#22c55e"
              />
            }
          >
            <Text className="mb-1 text-2xl font-bold text-white">
              {game.sport}
            </Text>
            <Text className="mb-4 text-zinc-400">{formatDateIST(game.scheduled_at).replace(',', ' ·')}</Text>

            <View className="mb-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
              <Text className="mb-1 text-lg font-semibold text-white">
                {Array.isArray(game.turfs) ? game.turfs[0]?.name : game.turfs?.name}
              </Text>
              <Text className="mb-3 text-sm text-zinc-400">
                {Array.isArray(game.turfs)
                  ? game.turfs[0]?.location
                  : game.turfs?.location}
              </Text>
              <Text className="mb-2 text-base font-semibold text-[#22c55e]">
                ₹{game.price_per_player} per player
              </Text>
              <SlotBadge available={availableSlots} total={game.total_slots} />
              <Text className="mt-3 text-sm text-zinc-400">
                Host:{' '}
                {Array.isArray(game.host)
                  ? game.host[0]?.full_name ?? 'SportSpot Host'
                  : game.host?.full_name ?? 'SportSpot Host'}
              </Text>
            </View>

            <Text className="mb-3 text-lg font-semibold text-white">
              Joined Players ({joinedPlayers.length})
            </Text>
            <View className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
              {joinedPlayers.length === 0 ? (
                <Text className="text-sm text-zinc-400">No players joined yet.</Text>
              ) : (
                joinedPlayers.map((player) => {
                  const profile = Array.isArray(player.profiles)
                    ? player.profiles[0]
                    : player.profiles
                  return (
                    <View
                      key={player.id}
                      className="mb-2 flex-row items-center justify-between"
                    >
                      <Text className="text-sm text-zinc-200">
                        {profile?.full_name ?? 'SportSpot Player'}
                      </Text>
                      <Text
                        className={`text-xs ${
                          player.payment_status === 'paid'
                            ? 'text-emerald-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {player.payment_status}
                      </Text>
                    </View>
                  )
                })
              )}
            </View>
          </ScrollView>

          <View className="border-t border-zinc-800 bg-[#0f0f0f] px-4 py-3">
            {isJoined ? (
              <View className="h-12 items-center justify-center rounded-xl bg-emerald-900">
                <Text className="text-base font-semibold text-emerald-200">
                  You&apos;re in!
                </Text>
              </View>
            ) : isFull ? (
              <View className="h-12 items-center justify-center rounded-xl bg-zinc-700">
                <Text className="text-base font-semibold text-zinc-300">
                  Game Full
                </Text>
              </View>
            ) : (
              <Pressable
                onPress={handleJoin}
                disabled={joining}
                className="h-12 items-center justify-center rounded-xl bg-[#22c55e]"
              >
                {joining ? (
                  <ActivityIndicator color="#0f0f0f" />
                ) : (
                  <Text className="text-base font-semibold text-[#0f0f0f]">
                    Join Game - ₹{game.price_per_player}
                  </Text>
                )}
              </Pressable>
            )}
          </View>
        </>
      )}
    </View>
  )
}
