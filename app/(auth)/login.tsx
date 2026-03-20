import { useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native'
import { router } from 'expo-router'

import { supabase } from '../../lib/supabase'

function normalizeIndianPhone(input: string) {
  const digits = input.replace(/\D/g, '').slice(-10)
  return `+91${digits}`
}

export default function LoginScreen() {
  const [phoneInput, setPhoneInput] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)

  const phoneDigits = phoneInput.replace(/\D/g, '').slice(0, 10)
  const fullPhone = normalizeIndianPhone(phoneInput)
  const canSendOtp = phoneDigits.length === 10 && !isSubmitting
  const canVerifyOtp = otp.trim().length >= 4 && !isSubmitting

  const handleSendOtp = async () => {
    if (!canSendOtp) return

    setIsSubmitting(true)
    setErrorMessage(null)
    setInfoMessage(null)

    const { error } = await supabase.auth.signInWithOtp({
      phone: fullPhone,
    })

    setIsSubmitting(false)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    setOtpSent(true)
    setInfoMessage(`OTP sent to ${fullPhone}`)
  }

  const handleVerifyOtp = async () => {
    if (!canVerifyOtp) return

    setIsSubmitting(true)
    setErrorMessage(null)
    setInfoMessage(null)

    const { error } = await supabase.auth.verifyOtp({
      phone: fullPhone,
      token: otp.trim(),
      type: 'sms',
    })

    setIsSubmitting(false)

    if (error) {
      setErrorMessage(error.message)
      return
    }

    router.replace('/(tabs)')
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-[#0f0f0f]"
    >
      <View className="flex-1 justify-center px-6">
        <Text className="mb-2 text-3xl font-bold text-white">SportSpot</Text>
        <Text className="mb-8 text-base text-zinc-300">
          Join pickup games near you
        </Text>

        <Text className="mb-2 text-sm text-zinc-300">Phone Number</Text>
        <View className="mb-4 flex-row items-center rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3">
          <Text className="mr-2 text-base text-zinc-100">+91</Text>
          <TextInput
            value={phoneDigits}
            onChangeText={setPhoneInput}
            keyboardType="phone-pad"
            placeholder="9876543210"
            placeholderTextColor="#71717a"
            maxLength={10}
            className="flex-1 text-base text-white"
          />
        </View>

        {otpSent && (
          <>
            <Text className="mb-2 text-sm text-zinc-300">Enter OTP</Text>
            <TextInput
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              placeholder="6-digit OTP"
              placeholderTextColor="#71717a"
              maxLength={6}
              className="mb-4 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-3 text-base text-white"
            />
          </>
        )}

        {errorMessage && (
          <Text className="mb-3 rounded-lg bg-red-950 px-3 py-2 text-sm text-red-300">
            {errorMessage}
          </Text>
        )}
        {infoMessage && (
          <Text className="mb-3 rounded-lg bg-emerald-950 px-3 py-2 text-sm text-emerald-300">
            {infoMessage}
          </Text>
        )}

        {!otpSent ? (
          <Pressable
            onPress={handleSendOtp}
            disabled={!canSendOtp}
            className={`h-12 items-center justify-center rounded-xl ${canSendOtp ? 'bg-[#22c55e]' : 'bg-zinc-700'}`}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#0f0f0f" />
            ) : (
              <Text className="text-base font-semibold text-[#0f0f0f]">
                Send OTP
              </Text>
            )}
          </Pressable>
        ) : (
          <Pressable
            onPress={handleVerifyOtp}
            disabled={!canVerifyOtp}
            className={`h-12 items-center justify-center rounded-xl ${canVerifyOtp ? 'bg-[#22c55e]' : 'bg-zinc-700'}`}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#0f0f0f" />
            ) : (
              <Text className="text-base font-semibold text-[#0f0f0f]">
                Verify OTP
              </Text>
            )}
          </Pressable>
        )}
      </View>
    </KeyboardAvoidingView>
  )
}
