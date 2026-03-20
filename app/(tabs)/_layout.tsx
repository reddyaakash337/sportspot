import { Pressable, Text, View } from 'react-native'
import { Link, Tabs } from 'expo-router'
import { BottomTabBar, type BottomTabBarProps } from '@react-navigation/bottom-tabs'

function TabsWithFab(props: BottomTabBarProps) {
  return (
    <View>
      <BottomTabBar {...props} />
      <Link href="/create-game" asChild>
        <Pressable className="absolute -top-6 self-center rounded-full bg-[#22c55e] px-6 py-3">
          <Text className="font-semibold text-[#0f0f0f]">+ Create</Text>
        </Pressable>
      </Link>
    </View>
  )
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabsWithFab {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: '#0f0f0f' },
        headerTintColor: '#ffffff',
        sceneStyle: { backgroundColor: '#0f0f0f' },
        tabBarStyle: {
          backgroundColor: '#111111',
          borderTopColor: '#27272a',
          height: 64,
        },
        tabBarActiveTintColor: '#22c55e',
        tabBarInactiveTintColor: '#a1a1aa',
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Browse',
          tabBarLabel: 'Browse',
        }}
      />
      <Tabs.Screen
        name="my-games"
        options={{
          title: 'My Games',
          tabBarLabel: 'My Games',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarLabel: 'Profile',
        }}
      />
    </Tabs>
  )
}
