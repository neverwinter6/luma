import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Plus, Settings2 } from 'lucide-react-native';
import type { TabKey } from './TabBar';
import { useAppStore } from '../store/AppStore';
import { AGENTS, AgentAvatar } from './AgentAvatar';
import { Txt } from './Txt';
import { colors, fonts } from '../theme';

type Props = {
  activeTab: TabKey;
  onNavigate: (tab: TabKey) => void;
  onOpenSettings: () => void;
  onNewChat: () => void;
};

export function DesktopSidebar({
  activeTab,
  onNavigate,
  onOpenSettings,
  onNewChat,
}: Props) {
  const { profile, data } = useAppStore();
  const openTasks = data.tasks.filter((task) => !task.done).length;
  const upcoming = data.events.filter((event) => new Date(event.end) > new Date()).length;

  const initials = profile.name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <View style={styles.sidebar}>
      <View style={styles.header}>
        <Txt style={styles.headerTitle}>Chats</Txt>
        <View style={styles.headerActions}>
          <Pressable
            onPress={onNewChat}
            accessibilityRole="button"
            accessibilityLabel="New conversation"
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            <Plus size={15} color={colors.inkSoft} strokeWidth={2} />
          </Pressable>
          <Pressable
            onPress={onOpenSettings}
            accessibilityRole="button"
            accessibilityLabel="Open settings"
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            <Settings2 size={14} color={colors.muted} strokeWidth={1.9} />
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
          const trailing =
            agent.key === 'runner'
              ? `${openTasks}`
              : agent.key === 'scheduler'
                ? `${upcoming}`
                : agent.key === 'planner'
                  ? 'Now'
                  : 'Live';
          return (
            <Pressable
              key={agent.key}
              onPress={() => onNavigate(agent.tab)}
              style={({ pressed }) => [
                styles.chatRow,
                active && styles.chatRowActive,
                pressed && styles.pressed,
              ]}
            >
              <AgentAvatar agent={agent} size={34} />
              <View style={styles.chatText}>
                <Txt style={styles.chatName} numberOfLines={1}>
                  {agent.name}
                </Txt>
                <Txt style={styles.chatPreview} numberOfLines={1}>
                  {agent.role}
                </Txt>
              </View>
              <View style={styles.trailing}>
                <Txt style={styles.trailingText}>{trailing}</Txt>
                {agent.key === 'luma' ? <View style={styles.liveDot} /> : null}
              </View>
            </Pressable>
          );
        })}

        <View style={styles.divider} />
        <Txt style={styles.sectionLabel}>Recent</Txt>
        <Pressable
          onPress={() => onNavigate('assistant')}
          style={({ pressed }) => [styles.recentRow, pressed && styles.pressed]}
        >
          <View style={styles.recentMark}>
            <Txt style={styles.recentInitial}>L</Txt>
          </View>
          <View style={styles.chatText}>
            <Txt style={styles.recentTitle} numberOfLines={1}>
              Today's conversation
            </Txt>
            <Txt style={styles.chatPreview} numberOfLines={1}>
              {data.messages.length} {data.messages.length === 1 ? 'message' : 'messages'}
            </Txt>
          </View>
        </Pressable>

        <View style={styles.divider} />
        <Txt style={styles.sectionLabel}>Workspace</Txt>
        {[
          { label: 'Today', tab: 'today' as TabKey, value: 'Live' },
          { label: 'Tasks', tab: 'tasks' as TabKey, value: `${openTasks} open` },
          { label: 'Calendar', tab: 'calendar' as TabKey, value: `${upcoming} upcoming` },
        ].map((item) => (
          <Pressable
            key={item.tab}
            onPress={() => onNavigate(item.tab)}
            accessibilityRole="button"
            accessibilityLabel={`Open ${item.label}`}
            style={({ pressed }) => [styles.workspaceRow, pressed && styles.pressed]}
          >
            <Txt style={styles.workspaceLabel}>{item.label}</Txt>
            <Txt style={styles.workspaceValue}>{item.value}</Txt>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.footer}>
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
          onPress={onOpenSettings}
          accessibilityRole="button"
          accessibilityLabel="Open settings"
          style={({ pressed }) => [styles.settingsButton, pressed && styles.pressed]}
        >
          <Settings2 size={15} color={colors.muted} strokeWidth={1.9} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 264,
    backgroundColor: colors.dark,
    borderRightWidth: 1,
    borderRightColor: colors.line,
    paddingTop: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  headerTitle: {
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
  iconButton: {
    width: 28,
    height: 28,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
  },
  pressed: {
    opacity: 0.58,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 10,
    paddingBottom: 20,
  },
  sectionLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 8,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.faint,
    paddingHorizontal: 8,
    marginTop: 10,
    marginBottom: 6,
  },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: 2,
  },
  chatRowActive: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.line,
  },
  chatText: {
    flex: 1,
    gap: 1,
  },
  chatName: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.ink,
  },
  chatPreview: {
    fontFamily: fonts.sans,
    fontSize: 9.5,
    lineHeight: 13,
    color: colors.muted,
  },
  trailing: {
    alignItems: 'flex-end',
    gap: 4,
    minWidth: 26,
  },
  trailingText: {
    fontFamily: fonts.mono,
    fontSize: 8,
    color: colors.faint,
  },
  liveDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.lime,
  },
  divider: {
    height: 1,
    backgroundColor: colors.line,
    marginVertical: 12,
    marginHorizontal: 8,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderRadius: 9,
  },
  recentMark: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentInitial: {
    fontFamily: fonts.wordmark,
    fontSize: 12,
    color: colors.ink,
  },
  recentTitle: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.inkSoft,
  },
  workspaceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  workspaceLabel: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.inkSoft,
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
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 13,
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
    fontSize: 9,
    color: colors.faint,
  },
  settingsButton: {
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
