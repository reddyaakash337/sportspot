import { ScrollView, Pressable, Text } from 'react-native'

type SportPickerProps = {
  options: string[]
  selected: string
  onSelect: (value: string) => void
}

export function SportPicker({ options, selected, onSelect }: SportPickerProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingRight: 8 }}
      className="mb-4"
    >
      {options.map((option) => {
        const isActive = option === selected
        return (
          <Pressable
            key={option}
            onPress={() => onSelect(option)}
            className={`mr-2 rounded-full border px-4 py-2 ${
              isActive
                ? 'border-[#22c55e] bg-emerald-950'
                : 'border-zinc-700 bg-zinc-900'
            }`}
          >
            <Text
              className={`text-sm font-medium ${
                isActive ? 'text-[#22c55e]' : 'text-zinc-300'
              }`}
            >
              {option}
            </Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}
