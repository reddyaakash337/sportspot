import { useEffect, useState } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { Slot, useRouter, useSegments } from 'expo-router'

import '../global.css'
import { supabase } from '../lib/supabase'

export default function RootLayout() {
  const router = useRouter()
  const segments = useSegments()
  const [checkingAuth, setCheckingAuth] = useState(true)

  useEffect(() => {
    let mounted = true

    const syncRoute = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (!mounted) return

      const inAuthGroup = segments[0] === '(auth)'

      if (!session && !inAuthGroup) {
        router.replace('/(auth)/login')
      } else if (session && inAuthGroup) {
        router.replace('/(tabs)')
      }

      setCheckingAuth(false)
    }

    syncRoute()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const inAuthGroup = segments[0] === '(auth)'
      if (!session && !inAuthGroup) {
        router.replace('/(auth)/login')
      } else if (session && inAuthGroup) {
        router.replace('/(tabs)')
      }
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [router, segments])

  if (checkingAuth) {
    return (
      <View className="flex-1 items-center justify-center bg-[#0f0f0f]">
        <ActivityIndicator color="#22c55e" />
      </View>
    )
  }

  return <Slot />
}
