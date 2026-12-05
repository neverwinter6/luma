import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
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
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import {
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
} from '@expo-google-fonts/jetbrains-mono';
import type { Task } from './src/types';
import { AppStoreProvider, useAppStore } from './src/store/AppStore';
import { TodayScreen } from './src/screens/TodayScreen';
import { TasksScreen } from './src/screens/TasksScreen';
import { CalendarScreen } from './src/screens/CalendarScreen';
import { AssistantScreen } from './src/screens/AssistantScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { AuthProvider, useAuth } from './src/auth/AuthProvider';
import { Orb } from './src/components/Orb';
import { TabBar, type TabKey } from './src/components/TabBar';
import { BotDrawer } from './src/components/BotDrawer';
import { DesktopSidebar } from './src/components/DesktopSidebar';
import { Txt } from './src/components/Txt';
import { TaskEditorSheet } from './src/components/TaskEditorSheet';
import { FocusModal } from './src/components/FocusModal';
import { colors, shadow } from './src/theme';
import { toDateKey } from './src/lib/dates';
import { syncReminders } from './src/lib/notifications';
import { completeOpenRouterAuth } from './src/lib/openrouter';

export default function App() {
  // Fonts load in the background. Rendering immediately avoids a blank black
  // screen on slow mobile networks; text swaps to the brand fonts once ready.
  useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof navigator === 'undefined') return;
    document.getElementById('boot')?.remove();
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AppGate />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

function AppGate() {
  const auth = useAuth();

  if (!auth.ready) {
    return (
      <View style={styles.authLoading}>
        <Orb size={50} glow />
        <ActivityIndicator color={colors.lime} style={styles.authSpinner} />
      </View>
    );
  }

  if (auth.configured && !auth.user) {
    return <AuthScreen />;
  }

  const userId = auth.user?.id ?? 'local';
  return (
    <AppStoreProvider
      key={userId}
      userId={userId}
      initialName={auth.user?.name}
    >
      <Root />
    </AppStoreProvider>
  );
}

function Root() {
  const { width, height } = useWindowDimensions();
  const {
    addTask,
    updateTask,
    deleteTask,
    clearChat,
    data,
    profile,
    hydrated,
    updateProfile,
  } = useAppStore();
  const oauthHandled = useRef(false);
  const [tab, setTab] = useState<TabKey>('assistant');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [taskSheetOpen, setTaskSheetOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskInitialDate, setTaskInitialDate] = useState<string>(() => toDateKey(new Date()));

  useEffect(() => {
    if (!profile.notificationsEnabled) return;
    syncReminders(data.tasks, data.events, true).catch(() => undefined);
  }, [data.tasks, data.events, profile.notificationsEnabled]);

  useEffect(() => {
    if (!hydrated || oauthHandled.current || Platform.OS !== 'web') return;
    oauthHandled.current = true;
    completeOpenRouterAuth()
      .then((key) => {
        if (!key) return;
        updateProfile({
          aiMode: 'openrouter',
          openrouterKey: key,
          openrouterModel: profile.openrouterModel || 'openrouter/free',
        });
        setSettingsOpen(true);
      })
      .catch((error: unknown) => {
        Alert.alert(
          'OpenRouter',
          error instanceof Error
            ? error.message
            : 'Could not connect OpenRouter. Try again.',
        );
      });
  }, [hydrated, updateProfile, profile.openrouterModel]);

  const isDesktop = Platform.OS === 'web' && width >= 1000;
  const isFramed = Platform.OS === 'web' && width >= 680;
  const framedHeight = Math.min(Math.max(height - 56, 620), 920);
  const desktopWidth = Math.min(width - 72, 1180);
  const desktopHeight = Math.max(540, Math.min(height - 64, 820));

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

  const screens = (desktop: boolean) => (
    <>
      {tab === 'today' ? (
        <TodayScreen
          onNavigate={setTab}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenMenu={desktop ? undefined : () => setDrawerOpen(true)}
          onEditTask={openEditTask}
          onStartFocus={() => setFocusOpen(true)}
        />
      ) : null}
      {tab === 'tasks' ? (
        <TasksScreen
          onOpenAssistant={() => setTab('assistant')}
          onOpenMenu={desktop ? undefined : () => setDrawerOpen(true)}
          onCreateTask={openNewTask}
          onEditTask={openEditTask}
        />
      ) : null}
      {tab === 'calendar' ? (
        <CalendarScreen
          onEditTask={openEditTask}
          onOpenAssistant={() => setTab('assistant')}
          onOpenMenu={desktop ? undefined : () => setDrawerOpen(true)}
        />
      ) : null}
      {tab === 'assistant' ? (
        <AssistantScreen
          desktop={desktop}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenMenu={desktop ? undefined : () => setDrawerOpen(true)}
        />
      ) : null}
    </>
  );

  return (
    <View style={[styles.outer, isFramed && styles.outerFramed]}>
      <View
        style={[
          styles.app,
          isDesktop
            ? {
                width: desktopWidth,
                height: desktopHeight,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: '#202020',
                ...shadow,
              }
            : isFramed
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

        {isDesktop ? (
          <>
            <View style={styles.windowChrome}>
              <View style={styles.trafficLights}>
                <View style={[styles.trafficDot, { backgroundColor: '#FF5F57' }]} />
                <View style={[styles.trafficDot, { backgroundColor: '#FEBC2E' }]} />
                <View style={[styles.trafficDot, { backgroundColor: '#28C840' }]} />
              </View>
              <Txt style={styles.chromeTitle}>luma</Txt>
            </View>
            <View style={styles.desktopBody}>
              <DesktopSidebar
                activeTab={tab}
                onNavigate={setTab}
                onOpenSettings={() => setSettingsOpen(true)}
                onNewChat={() => {
                  setTab('assistant');
                  clearChat();
                }}
              />
              <View style={styles.desktopMain}>{screens(true)}</View>
            </View>
          </>
        ) : (
          <>
            {screens(false)}
            <TabBar active={tab} onChange={setTab} />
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
          </>
        )}

        {settingsOpen ? (
          <View style={styles.overlay}>
            <SettingsScreen onClose={() => setSettingsOpen(false)} />
          </View>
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
  authLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    backgroundColor: '#070707',
  },
  authSpinner: {
    opacity: 0.65,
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
  windowChrome: {
    height: 34,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    backgroundColor: '#0B0B0B',
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    position: 'relative',
  },
  trafficLights: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    zIndex: 2,
  },
  trafficDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  chromeTitle: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    fontFamily: 'SpaceGrotesk_500Medium',
    fontSize: 11,
    letterSpacing: 0.2,
    color: colors.faint,
  },
  desktopBody: {
    flex: 1,
    flexDirection: 'row',
    minHeight: 0,
  },
  desktopMain: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.bg,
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
