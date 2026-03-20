import { View, Text } from 'react-native'

type TurfCardProps = {
  name: string
}

export function TurfCard({ name }: TurfCardProps) {
  return (
    <View>
      <Text>{name}</Text>
    </View>
  )
}
