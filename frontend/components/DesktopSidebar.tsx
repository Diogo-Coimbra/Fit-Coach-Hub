import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../store/useAuthStore';
import { useTheme } from '../store/useThemeStore';
import { useLanguage } from '../store/useLanguageStore';
import { radius, space } from '../theme';

interface NavItem {
  key: string;
  route: string;
  params?: Record<string, any>;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export default function DesktopSidebar() {
  const navigation = useNavigation<any>();
  const route = useRoute();
  const { user, trial, logout } = useAuthStore();
  const { colors, mode, toggleTheme } = useTheme();
  const { t } = useLanguage();

  if (!user) return null;

  const isCoach = user.role === 'COACH';
  const initial = (user.name || 'U').charAt(0).toUpperCase();

  const navItems: NavItem[] = isCoach
    ? [
        { key: 'dashboard-clients', route: 'Dashboard', params: { tab: 'clients' }, label: t('dashboard.myStudents'), icon: 'people-outline' },
        { key: 'dashboard-training', route: 'Dashboard', params: { tab: 'training' }, label: t('dashboard.myTraining'), icon: 'barbell-outline' },
        { key: 'nutrition', route: 'Nutrition', label: t('dashboard.nutritionAndPhotos'), icon: 'restaurant-outline' },
        { key: 'history', route: 'History', label: t('dashboard.history'), icon: 'calendar-outline' },
        { key: 'templates', route: 'Templates', label: t('dashboard.templates'), icon: 'library-outline' },
        {
          key: 'create',
          route: 'CreateWorkout',
          params: { isTemplate: true },
          label: t('dashboard.createWorkout'),
          icon: 'add-circle-outline',
        },
        { key: 'ai', route: 'AIGenerator', label: t('dashboard.aiGenerator'), icon: 'flash-outline' },
        { key: 'profile', route: 'Profile', label: t('profile.title'), icon: 'person-circle-outline' },
      ]
    : [
        { key: 'dashboard', route: 'Dashboard', label: t('dashboard.assignedWorkouts'), icon: 'barbell-outline' },
        { key: 'nutrition', route: 'Nutrition', label: t('dashboard.nutritionAndPhotos'), icon: 'restaurant-outline' },
        { key: 'history', route: 'History', label: t('dashboard.history'), icon: 'calendar-outline' },
        { key: 'profile', route: 'Profile', label: t('profile.title'), icon: 'person-circle-outline' },
      ];

  const currentTab = (route.params as any)?.tab || 'clients';

  const isRouteActive = (item: NavItem) => {
    if (item.key === 'dashboard-clients') {
      return (route.name === 'Dashboard' && currentTab !== 'training') || route.name === 'ClientDetails';
    }
    if (item.key === 'dashboard-training') {
      return route.name === 'Dashboard' && currentTab === 'training';
    }
    return route.name === item.route;
  };

  return (
    <View
      style={[
        styles.sidebar,
        {
          backgroundColor: colors.surface,
          borderRightColor: colors.border,
        },
      ]}
    >
      {/* Topo: Marca + Logótipo */}
      <TouchableOpacity
        style={styles.brandRow}
        activeOpacity={0.8}
        onPress={() => navigation.navigate('Dashboard')}
      >
        <Image source={require('../assets/icon.png')} style={styles.logo} resizeMode="contain" />
        <View style={{ flex: 1 }}>
          <Text style={[styles.brandName, { color: colors.text }]} numberOfLines={1}>
            Fit Coach Hub
          </Text>
          <Text style={[styles.brandRole, { color: colors.accent }]} numberOfLines={1}>
            {isCoach ? t('dashboard.roleCoach') : t('dashboard.roleClient')}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Badge de Estado da Subscrição (apenas COACH) */}
      {isCoach ? (
        <TouchableOpacity
          style={[
            styles.subPill,
            {
              backgroundColor:
                user.subscriptionStatus === 'active'
                  ? colors.accentDim
                  : trial?.isExpired
                  ? colors.dangerDim
                  : colors.surface2,
              borderColor:
                user.subscriptionStatus === 'active'
                  ? colors.accent
                  : trial?.isExpired
                  ? colors.danger
                  : colors.border,
            },
          ]}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('Profile')}
        >
          <Ionicons
            name={
              user.subscriptionStatus === 'active'
                ? 'checkmark-circle'
                : trial?.isExpired
                ? 'alert-circle'
                : 'time-outline'
            }
            size={15}
            color={
              user.subscriptionStatus === 'active'
                ? colors.accent
                : trial?.isExpired
                ? colors.danger
                : colors.accent
            }
          />
          <Text
            style={[
              styles.subPillText,
              {
                color:
                  trial?.isExpired && user.subscriptionStatus !== 'active'
                    ? colors.danger
                    : colors.text,
              },
            ]}
            numberOfLines={1}
          >
            {user.subscriptionStatus === 'active'
              ? `Pro · ${t('subscription.statusActive')}`
              : trial?.isExpired
              ? t('subscription.statusExpired')
              : `Trial · ${trial?.daysLeft ?? 0}d`}
          </Text>
        </TouchableOpacity>
      ) : null}

      {/* Navegação Principal */}
      <View style={styles.navList}>
        {navItems.map((item) => {
          const active = isRouteActive(item);
          return (
            <TouchableOpacity
              key={item.key}
              style={[
                styles.navItem,
                active && {
                  backgroundColor: colors.accentDim,
                  borderColor: colors.accent + '40',
                },
              ]}
              activeOpacity={0.75}
              onPress={() => navigation.navigate(item.route, item.params)}
            >
              <Ionicons
                name={item.icon}
                size={19}
                color={active ? colors.accent : colors.muted}
              />
              <Text
                style={[
                  styles.navLabel,
                  { color: active ? colors.text : colors.muted },
                  active && { fontWeight: '700' },
                ]}
                numberOfLines={1}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Rodapé: Tema + Perfil + Logout */}
      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.themeBtn, { backgroundColor: colors.surface2, borderColor: colors.border }]}
          onPress={toggleTheme}
          activeOpacity={0.8}
        >
          <Ionicons
            name={mode === 'dark' ? 'sunny-outline' : 'moon-outline'}
            size={16}
            color={colors.muted}
          />
          <Text style={[styles.themeBtnText, { color: colors.text }]}>
            {mode === 'dark' ? t('profile.themeLight') : t('profile.themeDark')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.userRow}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('Profile')}
        >
          {user.picture ? (
            <Image source={{ uri: user.picture }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatarFallback, { backgroundColor: colors.accentDim }]}>
              <Text style={[styles.avatarLetter, { color: colors.accent }]}>{initial}</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={[styles.userName, { color: colors.text }]} numberOfLines={1}>
              {user.name}
            </Text>
            <Text style={[styles.userEmail, { color: colors.muted }]} numberOfLines={1}>
              {user.email}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutBtn}
          activeOpacity={0.75}
          onPress={() => logout()}
        >
          <Ionicons name="log-out-outline" size={17} color={colors.danger} />
          <Text style={[styles.logoutText, { color: colors.danger }]}>{t('profile.logoutBtn')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 248,
    height: '100%',
    borderRightWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 20,
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  logo: {
    width: 38,
    height: 38,
    borderRadius: 10,
  },
  brandName: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  brandRole: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  subPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: 18,
  },
  subPillText: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  navList: {
    flex: 1,
    gap: 6,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  navLabel: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  footer: {
    borderTopWidth: 1,
    paddingTop: 14,
    gap: 10,
  },
  themeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  themeBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 4,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  avatarFallback: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: 14,
    fontWeight: '800',
  },
  userName: {
    fontSize: 13,
    fontWeight: '700',
  },
  userEmail: {
    fontSize: 11,
    marginTop: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
