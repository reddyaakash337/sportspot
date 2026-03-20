import { useCallback, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { router } from 'expo-router'
import { useFocusEffect } from '@react-navigation/native'

import { LoadingSkeleton } from '../../components/LoadingSkeleton'
import { supabase } from '../../lib/supabase'

const SPORT_OPTIONS = [
  'Football',
  'Cricket',
  'Basketball',
  'Badminton',
  'Tennis',
]

type ProfileRow = {
  full_name: string | null
  phone: string | null
  sports: string[] | null
  avatar_url: string | null
}

export default function ProfileScreen() {
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  const [userId, setUserId] = useState<string | null>(null)
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('+91')
  const [sports, setSports] = useState<string[]>([])
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)

  const initials = useMemo(() => {
    if (!fullName.trim()) return 'SP'
    return fullName
      .trim()
      .split(' ')
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('')
  }, [fullName])

  const loadProfile = useCallback(async (isRefresh = false) => {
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
      setError(userError?.message ?? 'Please login first.')
      setLoading(false)
      setRefreshing(false)
      return
    }

    setUserId(user.id)
    setPhone(user.phone ?? '+91')

    const { data, error: profileError } = await supabase
      .from('profiles')
      .select('full_name, phone, sports, avatar_url')
      .eq('id', user.id)
      .maybeSingle()

    if (profileError) {
      setError(profileError.message)
    } else if (data) {
      const profile = data as ProfileRow
      setFullName(profile.full_name ?? '')
      setPhone(profile.phone ?? user.phone ?? '+91')
      setSports(profile.sports ?? [])
      setAvatarUrl(profile.avatar_url)
    }

    setLoading(false)
    setRefreshing(false)
  }, [])

  useFocusEffect(
    useCallback(() => {
      loadProfile()
    }, [loadProfile])
  )

  const toggleSport = (sport: string) => {
    setSports((prev) =>
      prev.includes(sport)
        ? prev.filter((item) => item !== sport)
        : [...prev, sport]
    )
  }

  const handleSave = async () => {
    if (!userId) return

    setSaving(true)
    setError(null)
    setInfo(null)

    const normalizedPhone = phone.startsWith('+91') ? phone : `+91${phone}`
    const { error: upsertError } = await supabase.from('profiles').upsert({
      id: userId,
      full_name: fullName.trim() || null,
      phone: normalizedPhone,
      sports,
      avatar_url: avatarUrl,
    })

    setSaving(false)

    if (upsertError) {
      setError(upsertError.message)
      return
    }

    setPhone(normalizedPhone)
    setInfo('Profile saved.')
  }

  const handleSignOut = async () => {
    setSigningOut(true)
    setError(null)
    setInfo(null)

    const { error: signOutError } = await supabase.auth.signOut()
    setSigningOut(false)

    if (signOutError) {
      setError(signOutError.message)
      return
    }

    router.replace('/(auth)/login')
  }

  return (
    <View className="flex-1 bg-[#0f0f0f]">
      {loading ? (
        <View className="px-4 pt-4">
          <LoadingSkeleton count={2} />
        </View>
      ) : (
        <ScrollView
          className="flex-1 px-4 pt-4"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadProfile(true)}
              tintColor="#22c55e"
            />
          }
        >
          <Text className="mb-1 text-2xl font-bold text-white">Profile</Text>
          <Text className="mb-4 text-sm text-zinc-400">
            Manage your SportSpot identity
          </Text>

          <View className="mb-4 items-center">
            <View className="h-20 w-20 items-center justify-center rounded-full bg-emerald-900">
              <Text className="text-2xl font-bold text-emerald-200">
                {avatarUrl ? '🧑' : initials}
              </Text>
            </View>
          </View>

          <Text className="mb-2 text-sm text-zinc-300">Full Name</Text>
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            placeholder="Your name"
            placeholderTextColor="#71717a"
            className="mb-4 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-white"
          />

          <Text className="mb-2 text-sm text-zinc-300">Phone</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="+919876543210"
            placeholderTextColor="#71717a"
            className="mb-4 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-white"
          />

          <Text className="mb-2 text-sm text-zinc-300">Sports Preferences</Text>
          <View className="mb-4 flex-row flex-wrap">
            {SPORT_OPTIONS.map((sport) => {
              const active = sports.includes(sport)
              return (
                <Pressable
                  key={sport}
                  onPress={() => toggleSport(sport)}
                  className={`mb-2 mr-2 rounded-full border px-4 py-2 ${
                    active
                      ? 'border-[#22c55e] bg-emerald-950'
                      : 'border-zinc-700 bg-zinc-900'
                  }`}
                >
                  <Text
                    className={`text-sm ${active ? 'text-[#22c55e]' : 'text-zinc-300'}`}
                  >
                    {sport}
                  </Text>
                </Pressable>
              )
            })}
          </View>

          {error && (
            <Text className="mb-3 rounded-lg bg-red-950 px-3 py-2 text-sm text-red-300">
              {error}
            </Text>
          )}
          {info && (
            <Text className="mb-3 rounded-lg bg-emerald-950 px-3 py-2 text-sm text-emerald-300">
              {info}
            </Text>
          )}

          <Pressable
            onPress={handleSave}
            disabled={saving}
            className={`mb-3 h-12 items-center justify-center rounded-xl ${
              saving ? 'bg-zinc-700' : 'bg-[#22c55e]'
            }`}
          >
            {saving ? (
              <ActivityIndicator color="#0f0f0f" />
            ) : (
              <Text className="text-base font-semibold text-[#0f0f0f]">
                Save Profile
              </Text>
            )}
          </Pressable>

          <Pressable
            onPress={handleSignOut}
            disabled={signingOut}
            className={`mb-8 h-12 items-center justify-center rounded-xl border ${
              signingOut ? 'border-zinc-700 bg-zinc-900' : 'border-red-800 bg-red-950'
            }`}
          >
            {signingOut ? (
              <ActivityIndicator color="#fca5a5" />
            ) : (
              <Text className="text-base font-semibold text-red-300">
                Sign out
              </Text>
            )}
          </Pressable>
        </ScrollView>
      )}
    </View>
  )
}
