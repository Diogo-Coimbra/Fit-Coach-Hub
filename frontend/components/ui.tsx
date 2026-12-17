import React from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { radius, space } from '../theme';
import { useTheme } from '../store/useThemeStore';
import { useLanguage } from '../store/useLanguageStore';
import { useAuthStore } from '../store/useAuthStore';
import { useResponsive } from '../hooks/useResponsive';
import DesktopSidebar from './DesktopSidebar';

export function showAlert(title: string, message?: string) {
  if (Platform.OS === 'web') {
    window.alert(message ? `${title}\n\n${message}` : title);
  } else {
    Alert.alert(title, message);
  }
}

export function showConfirm(
  title: string,
  message: string,
  onConfirm: () => void | Promise<void>,
  options?: { confirmText?: string; cancelText?: string; destructive?: boolean }
) {
  if (Platform.OS === 'web') {
    const confirmed = window.confirm(`${title}\n\n${message}`);
    if (confirmed) {
      onConfirm();
    }
  } else {
    Alert.alert(title, message, [
      { text: options?.cancelText || 'Cancelar', style: 'cancel' },
      {
        text: options?.confirmText || 'Confirmar',
        style: options?.destructive ? 'destructive' : 'default',
        onPress: () => {
          onConfirm();
        },
      },
    ]);
  }
}

export function Screen({
  children,
  style,
  noSidebar = false,
  maxWidth = 1140,
  fullWidth = false,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  noSidebar?: boolean;
  maxWidth?: number;
  fullWidth?: boolean;
}) {
  const { colors } = useTheme();
  const user = useAuthStore((s) => s.user);
  const { isDesktop, isTablet } = useResponsive();

  // Em Desktop Web com utilizador autenticado, apresenta layout SaaS com Sidebar fixa à esquerda
  if (isDesktop && user && !noSidebar) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, flexDirection: 'row' }}>
        <DesktopSidebar />
        <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center' }}>
          <View
            style={[
              {
                flex: 1,
                width: '100%',
                maxWidth: fullWidth ? undefined : maxWidth,
                paddingHorizontal: 20,
              },
              style,
            ]}
          >
            {children}
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // Em Tablet Web (ou Desktop sem sidebar, ex: Login), centra o conteúdo para não esticar
  if ((isDesktop || isTablet) && !fullWidth) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center' }}>
        <View
          style={[
            {
              flex: 1,
              width: '100%',
              maxWidth,
            },
            style,
          ]}
        >
          {children}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[{ flex: 1, backgroundColor: colors.bg }, style]}>
      {children}
    </SafeAreaView>
  );
}

export function BackButton({
  onPress,
  label,
  style,
}: {
  onPress: () => void;
  label?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.backBtn,
        label ? styles.backBtnWithLabel : styles.backBtnCircle,
        {
          backgroundColor: colors.surface2,
          borderColor: colors.border,
          opacity: pressed ? 0.7 : 1,
        },
        style,
      ]}
      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
    >
      <Ionicons name="arrow-back" size={22} color={colors.text} />
      {label ? (
        <Text style={[styles.backLabel, { color: colors.text }]}>{label}</Text>
      ) : null}
    </Pressable>
  );
}

export function Title({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
}) {
  const { colors } = useTheme();
  return <Text style={[styles.title, { color: colors.text }, style]}>{children}</Text>;
}

export function Subtitle({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<TextStyle>;
}) {
  const { colors } = useTheme();
  return <Text style={[styles.subtitle, { color: colors.muted }, style]}>{children}</Text>;
}

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  icon,
}: {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.btn,
        variant === 'primary' && { backgroundColor: colors.accent },
        variant === 'secondary' && {
          backgroundColor: colors.surface2,
          borderWidth: 1,
          borderColor: colors.border,
        },
        variant === 'ghost' && styles.btnGhost,
        variant === 'danger' && {
          backgroundColor: colors.dangerDim,
          borderWidth: 1,
          borderColor: colors.danger,
        },
        (disabled || loading) && styles.btnDisabled,
        pressed && !disabled && styles.btnPressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.onAccent : colors.text} />
      ) : (
        <View style={styles.btnInner}>
          {icon ? (
            <Ionicons
              name={icon}
              size={18}
              color={
                variant === 'primary'
                  ? colors.onAccent
                  : variant === 'danger'
                  ? colors.danger
                  : colors.text
              }
            />
          ) : null}
          <Text
            style={[
              styles.btnText,
              { color: colors.text },
              variant === 'primary' && { color: colors.onAccent, fontWeight: '700' },
              variant === 'danger' && { color: colors.danger },
            ]}
          >
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  style,
  ...props
}: TextInputProps & { label: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.muted }]}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.muted}
        {...props}
        style={[
          styles.input,
          {
            backgroundColor: colors.surface,
            color: colors.text,
            borderColor: colors.border,
          },
          style,
        ]}
      />
    </View>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.progressBg, { backgroundColor: colors.surface2 }]}>
      <View
        style={[
          styles.progressFill,
          {
            backgroundColor: colors.accent,
            width: `${Math.min(Math.max(value, 0), 100)}%`,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  backBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Platform.OS === 'android' ? 12 : 8,
    marginBottom: space.md,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  backBtnCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  backBtnWithLabel: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 20,
    gap: 6,
  },
  backLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 15,
    marginTop: 6,
    lineHeight: 22,
  },
  card: {
    borderRadius: radius.md,
    borderWidth: 1,
    padding: space.md,
  },
  btn: {
    minHeight: 50,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.md,
  },
  btnGhost: {
    backgroundColor: 'transparent',
  },
  btnDisabled: {
    opacity: 0.55,
  },
  btnPressed: {
    opacity: 0.85,
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btnText: {
    fontSize: 16,
    fontWeight: '600',
  },
  field: {
    marginBottom: space.md,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    letterSpacing: 0.2,
  },
  input: {
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 1,
  },
  progressBg: {
    height: 8,
    borderRadius: radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radius.full,
  },
});
