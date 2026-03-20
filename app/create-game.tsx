import { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { router } from 'expo-router'

import { SportPicker } from '../components/SportPicker'
import { LoadingSkeleton } from '../components/LoadingSkeleton'
import { supabase } from '../lib/supabase'

type Turf = {
  id: string
  name: string
  location: string
}

const SPORTS = ['Football', 'Cricket', 'Basketball', 'Badminton', 'Tennis']

export default function CreateGameScreen() {
  const [sport, setSport] = useState('Football')
  const [turfId, setTurfId] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [totalSlots, setTotalSlots] = useState('10')
  const [pricePerPlayer, setPricePerPlayer] = useState('200')
  const [turfs, setTurfs] = useState<Turf[]>([])
  const [loadingTurfs, setLoadingTurfs] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successInfo, setSuccessInfo] = useState<string | null>(null)

  const selectedTurf = useMemo(
    () => turfs.find((turf) => turf.id === turfId) ?? null,
    [turfs, turfId]
  )

  useEffect(() => {
    const loadTurfs = async () => {
      setLoadingTurfs(true)
      setError(null)
      const { data, error: turfError } = await supabase
        .from('turfs')
        .select('id, name, location')
        .order('name', { ascending: true })

      if (turfError) {
        setError(turfError.message)
        setTurfs([])
      } else {
        const turfRows = (data ?? []) as Turf[]
        setTurfs(turfRows)
        if (turfRows.length > 0) {
          setTurfId((prev) => prev || turfRows[0].id)
        }
      }
      setLoadingTurfs(false)
    }

    loadTurfs()
  }, [])

  const validate = () => {
    if (!sport || !turfId || !date || !time || !totalSlots || !pricePerPlayer) {
      return 'Please fill all fields.'
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return 'Date must be in YYYY-MM-DD format.'
    }
    if (!/^\d{2}:\d{2}$/.test(time)) {
      return 'Time must be in HH:MM format.'
    }

    const slots = Number(totalSlots)
    const price = Number(pricePerPlayer)

    if (!Number.isFinite(slots) || slots < 2 || slots > 22) {
      return 'Total slots must be between 2 and 22.'
    }
    if (!Number.isFinite(price) || price <= 0) {
      return 'Price per player must be greater than 0.'
    }

    return null
  }

  const handleCreateGame = async () => {
    const validationError = validate()
    setError(validationError)
    setSuccessInfo(null)
    if (validationError) return

    setSaving(true)

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError || !user) {
      setError(userError?.message ?? 'Please login first.')
      setSaving(false)
      return
    }

    const scheduledAt = `${date}T${time}:00+05:30`
    const { data, error: insertError } = await supabase
      .from('games')
      .insert({
        turf_id: turfId,
        host_id: user.id,
        sport,
        scheduled_at: scheduledAt,
        total_slots: Number(totalSlots),
        filled_slots: 0,
        price_per_player: Number(pricePerPlayer),
        status: 'open',
      })
      .select('id')
      .single()

    if (insertError) {
      setError(insertError.message)
      setSaving(false)
      return
    }

    setSuccessInfo('Game created successfully.')
    setSaving(false)
    router.replace(`/game/${data.id}`)
  }

  return (
    <ScrollView className="flex-1 bg-[#0f0f0f]" contentContainerStyle={{ padding: 16 }}>
      <Text className="mb-1 text-2xl font-bold text-white">Create Game</Text>
      <Text className="mb-4 text-sm text-zinc-400">
        Host your next pickup game
      </Text>

      <Text className="mb-2 text-sm text-zinc-300">Sport</Text>
      <SportPicker options={SPORTS} selected={sport} onSelect={setSport} />

      <Text className="mb-2 text-sm text-zinc-300">Turf</Text>
      {loadingTurfs ? (
        <LoadingSkeleton count={1} />
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-4"
        >
          {turfs.map((turf) => {
            const active = turf.id === turfId
            return (
              <Pressable
                key={turf.id}
                onPress={() => setTurfId(turf.id)}
                className={`mr-2 rounded-xl border px-4 py-3 ${
                  active
                    ? 'border-[#22c55e] bg-emerald-950'
                    : 'border-zinc-700 bg-zinc-900'
                }`}
              >
                <Text className={active ? 'text-[#22c55e]' : 'text-zinc-200'}>
                  {turf.name}
                </Text>
                <Text className="text-xs text-zinc-400">{turf.location}</Text>
              </Pressable>
            )
          })}
        </ScrollView>
      )}

      {selectedTurf && (
        <Text className="mb-4 text-xs text-zinc-500">
          Selected turf: {selectedTurf.name}
        </Text>
      )}

      <Text className="mb-2 text-sm text-zinc-300">Date (YYYY-MM-DD)</Text>
      <TextInput
        value={date}
        onChangeText={setDate}
        placeholder="2026-03-22"
        placeholderTextColor="#71717a"
        className="mb-4 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-white"
      />

      <Text className="mb-2 text-sm text-zinc-300">Time (HH:MM)</Text>
      <TextInput
        value={time}
        onChangeText={setTime}
        placeholder="18:00"
        placeholderTextColor="#71717a"
        className="mb-4 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-white"
      />

      <Text className="mb-2 text-sm text-zinc-300">Total Slots (2-22)</Text>
      <TextInput
        value={totalSlots}
        onChangeText={setTotalSlots}
        keyboardType="number-pad"
        className="mb-4 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-white"
      />

      <Text className="mb-2 text-sm text-zinc-300">Price Per Player (₹)</Text>
      <TextInput
        value={pricePerPlayer}
        onChangeText={setPricePerPlayer}
        keyboardType="number-pad"
        className="mb-4 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-white"
      />

      {error && (
        <Text className="mb-3 rounded-lg bg-red-950 px-3 py-2 text-sm text-red-300">
          {error}
        </Text>
      )}
      {successInfo && (
        <Text className="mb-3 rounded-lg bg-emerald-950 px-3 py-2 text-sm text-emerald-300">
          {successInfo}
        </Text>
      )}

      <Pressable
        onPress={handleCreateGame}
        disabled={saving || loadingTurfs}
        className={`h-12 items-center justify-center rounded-xl ${
          saving || loadingTurfs ? 'bg-zinc-700' : 'bg-[#22c55e]'
        }`}
      >
        {saving ? (
          <ActivityIndicator color="#0f0f0f" />
        ) : (
          <Text className="text-base font-semibold text-[#0f0f0f]">
            Create Game
          </Text>
        )}
      </Pressable>
    </ScrollView>
  )
}
