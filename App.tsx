import React, { useState } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import {
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
  JetBrainsMono_600SemiBold,
} from '@expo-google-fonts/jetbrains-mono';
import type { Task } from './src/types';
import { AppStoreProvider, useAppStore } from './src/store/AppStore';
import { TodayScreen } from './src/screens/TodayScreen';
import { TasksScreen } from './src/screens/TasksScreen';
import { CalendarScreen } from './src/screens/CalendarScreen';
import { AssistantScreen } from './src/screens/AssistantScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { TabBar, type TabKey } from './src/components/TabBar';
import { BotDrawer } from './src/components/BotDrawer';
import { TaskEditorSheet } from './src/components/TaskEditorSheet';
import { FocusModal } from './src/components/FocusModal';
import { colors, shadow } from './src/theme';
import { toDateKey } from './src/lib/dates';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
    JetBrainsMono_600SemiBold,
  });

  if (!fontsLoaded && !fontError) {
    return <View style={styles.loading} />;
  }

  return (
    <SafeAreaProvider>
      <AppStoreProvider>
        <Root />
      </AppStoreProvider>
    </SafeAreaProvider>
  );
}

function Root() {
  const { width, height } = useWindowDimensions();
  const { addTask, updateTask, deleteTask, clearChat } = useAppStore();
  const [tab, setTab] = useState<TabKey>('assistant');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [taskSheetOpen, setTaskSheetOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskInitialDate, setTaskInitialDate] = useState<string>(() => toDateKey(new Date()));

  const isFramed = Platform.OS === 'web' && width >= 680;
  const framedHeight = Math.min(Math.max(height - 56, 620), 920);

  const openNewTask = () => {
    setEditingTask(null);
    setTaskInitialDate(toDateKey(new Date()));
    setTaskSheetOpen(true);
  };

  const openEditTask = (task: Task) => {
    setEditingTask(task);
    setTaskSheetOpen(true);
  };

  const closeTaskSheet = () => {
    setTaskSheetOpen(false);
    setTimeout(() => setEditingTask(null), 220);
  };

  return (
    <View style={[styles.outer, isFramed && styles.outerFramed]}>
      <View
        style={[
          styles.app,
          isFramed
            ? {
                width: 432,
                height: framedHeight,
                borderRadius: 24,
                borderWidth: 1,
                borderColor: '#1F1F1F',
                ...shadow,
              }
            : styles.appNative,
        ]}
      >
        <StatusBar style="light" />
        {tab === 'today' ? (
          <TodayScreen
            onNavigate={setTab}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenMenu={() => setDrawerOpen(true)}
            onEditTask={openEditTask}
            onStartFocus={() => setFocusOpen(true)}
          />
        ) : null}
        {tab === 'tasks' ? (
          <TasksScreen
            onOpenAssistant={() => setTab('assistant')}
            onOpenMenu={() => setDrawerOpen(true)}
            onCreateTask={openNewTask}
            onEditTask={openEditTask}
          />
        ) : null}
        {tab === 'calendar' ? (
          <CalendarScreen
            onEditTask={openEditTask}
            onOpenAssistant={() => setTab('assistant')}
            onOpenMenu={() => setDrawerOpen(true)}
          />
        ) : null}
        {tab === 'assistant' ? (
          <AssistantScreen
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenMenu={() => setDrawerOpen(true)}
          />
        ) : null}

        <TabBar active={tab} onChange={setTab} />

        {settingsOpen ? (
          <View style={styles.overlay}>
            <SettingsScreen onClose={() => setSettingsOpen(false)} />
          </View>
        ) : null}

        {drawerOpen ? (
          <BotDrawer
            activeTab={tab}
            onClose={() => setDrawerOpen(false)}
            onNavigate={setTab}
            onOpenSettings={() => setSettingsOpen(true)}
            onNewChat={() => {
              setTab('assistant');
              clearChat();
            }}
          />
        ) : null}
      </View>

      <TaskEditorSheet
        visible={taskSheetOpen}
        onClose={closeTaskSheet}
        initialDateKey={taskInitialDate}
        task={editingTask}
        onSave={(input) => {
          if (editingTask) {
            updateTask(editingTask.id, input);
          } else {
            addTask(input);
          }
        }}
        onDelete={
          editingTask
            ? () => {
                deleteTask(editingTask.id);
              }
            : undefined
        }
      />

      <FocusModal visible={focusOpen} onClose={() => setFocusOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: '#070707',
  },
  outer: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  outerFramed: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#030303',
    overflow: 'hidden',
  },
  app: {
    flex: 1,
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
  appNative: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 40,
    elevation: 40,
    backgroundColor: colors.bg,
  },

});
