import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { ChevronRight, Plus, Settings2, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { TabKey } from './TabBar';
import { useAppStore } from '../store/AppStore';
import { AGENTS, AgentAvatar } from './AgentAvatar';
import { Orb } from './Orb';
import { Txt } from './Txt';
import { colors, fonts } from '../theme';

type Props = {
  activeTab: TabKey;
  onClose: () => void;
  onNavigate: (tab: TabKey) => void;
  onOpenSettings: () => void;
  onNewChat: () => void;
};

export function BotDrawer({
  activeTab,
  onClose,
  onNavigate,
  onOpenSettings,
  onNewChat,
}: Props) {
  const { profile, data } = useAppStore();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const panelWidth = Math.min(310, width - 44);
  const translateX = useRef(new Animated.Value(-panelWidth)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, translateX]);

  const initials = profile.name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <View style={styles.root}>
      <Animated.View style={[styles.backdrop, { opacity }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close sidebar" />
      </Animated.View>
      <Animated.View
        style={[
          styles.panel,
          {
            width: panelWidth,
            paddingTop: insets.top + 16,
            transform: [{ translateX }],
          },
        ]}
      >
        <View style={styles.header}>
          <Txt style={styles.drawerTitle}>Chats</Txt>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                onNewChat();
                onClose();
              }}
              accessibilityRole="button"
              accessibilityLabel="New conversation"
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
            >
              <Plus size={14} color={colors.inkSoft} strokeWidth={2} />
            </Pressable>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close sidebar"
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
            >
              <X size={15} color={colors.muted} strokeWidth={2} />
            </Pressable>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Txt style={styles.sectionLabel}>Today</Txt>

          {AGENTS.map((agent) => {
            const active = agent.tab === activeTab;
            return (
              <Pressable
                key={agent.key}
                onPress={() => {
                  onNavigate(agent.tab);
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.agentRow,
                  active && styles.agentRowActive,
                  pressed && styles.pressed,
                ]}
              >
                <AgentAvatar agent={agent} size={35} />
                <View style={styles.agentText}>
                  <Txt style={styles.agentName}>{agent.name}</Txt>
                  <Txt style={styles.agentRole}>{agent.role}</Txt>
                </View>
                <View style={[styles.statusDot, { backgroundColor: agent.color }]} />
              </Pressable>
            );
          })}

          <View style={styles.divider} />

          <Txt style={styles.sectionLabel}>Recent</Txt>
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [styles.recentRow, pressed && styles.pressed]}
          >
            <View style={styles.recentIcon}>
              <Orb size={22} />
            </View>
            <View style={styles.agentText}>
              <Txt style={styles.recentTitle} numberOfLines={1}>
                Today's conversation
              </Txt>
              <Txt style={styles.recentMeta}>
                {data.messages.length} {data.messages.length === 1 ? 'message' : 'messages'} · just now
              </Txt>
            </View>
            <ChevronRight size={14} color={colors.faint} strokeWidth={1.8} />
          </Pressable>

          <View style={styles.divider} />

          <Txt style={styles.sectionLabel}>Workspace</Txt>
          {[
            { label: 'Today', tab: 'today' as TabKey, value: 'Live' },
            { label: 'Tasks', tab: 'tasks' as TabKey, value: `${data.tasks.filter((task) => !task.done).length} open` },
            {
              label: 'Calendar',
              tab: 'calendar' as TabKey,
              value: `${data.events.filter((event) => new Date(event.end) > new Date()).length} upcoming`,
            },
          ].map((item) => (
            <Pressable
              key={item.tab}
              onPress={() => {
                onNavigate(item.tab);
                onClose();
              }}
              style={({ pressed }) => [styles.workspaceRow, pressed && styles.pressed]}
            >
              <Txt style={styles.workspaceLabel}>{item.label}</Txt>
              <View style={styles.workspaceMeta}>
                <Txt style={styles.workspaceValue}>{item.value}</Txt>
                <ChevronRight size={13} color={colors.faint} strokeWidth={1.8} />
              </View>
            </Pressable>
          ))}
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 14) }]}>
          <View style={styles.userAvatar}>
            <Txt style={styles.userInitials}>{initials || 'A'}</Txt>
          </View>
          <View style={styles.userText}>
            <Txt style={styles.userName} numberOfLines={1}>
              {profile.name || 'Alex'}
            </Txt>
            <Txt style={styles.userRole} numberOfLines={1}>
              {profile.role || 'Product lead'}
            </Txt>
          </View>
          <Pressable
            onPress={() => {
              onOpenSettings();
              onClose();
            }}
            style={({ pressed }) => [styles.settingsButton, pressed && styles.pressed]}
            accessibilityLabel="Open settings"
          >
            <Settings2 size={16} color={colors.muted} strokeWidth={1.9} />
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 50,
    elevation: 50,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.overlay,
  },
  panel: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#0A0A0A',
    borderRightWidth: 1,
    borderRightColor: colors.line,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  drawerTitle: {
    fontFamily: fonts.semi,
    fontSize: 18,
    letterSpacing: -0.4,
    color: colors.ink,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
  },
  pressed: {
    opacity: 0.6,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 10,
    paddingTop: 18,
    paddingBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 7,
    marginBottom: 7,
  },
  sectionLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 8,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: colors.faint,
    paddingHorizontal: 7,
    marginBottom: 7,
  },
  addButton: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -7,
  },
  agentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 9,
    marginBottom: 2,
  },
  agentRowActive: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
  },
  agentText: {
    flex: 1,
    gap: 1,
  },
  agentName: {
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 17,
    color: colors.ink,
  },
  agentRole: {
    fontFamily: fonts.sans,
    fontSize: 10,
    lineHeight: 14,
    color: colors.muted,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginRight: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.line,
    marginVertical: 16,
    marginHorizontal: 7,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 9,
  },
  recentIcon: {
    width: 35,
    height: 35,
    borderRadius: 9,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },

  recentTitle: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    color: colors.inkSoft,
  },
  recentMeta: {
    fontFamily: fonts.mono,
    fontSize: 8,
    color: colors.faint,
  },
  workspaceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 7,
  },
  workspaceLabel: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.inkSoft,
  },
  workspaceMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  workspaceValue: {
    fontFamily: fonts.mono,
    fontSize: 8.5,
    color: colors.faint,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.surfaceStrong,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInitials: {
    fontFamily: fonts.monoMedium,
    fontSize: 9,
    color: colors.ink,
  },
  userText: {
    flex: 1,
    gap: 1,
  },
  userName: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.ink,
  },
  userRole: {
    fontFamily: fonts.sans,
    fontSize: 9.5,
    color: colors.faint,
  },
  settingsButton: {
    width: 30,
    height: 30,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
