import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  Platform,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../store/useAuthStore';
import { ColorScheme, radius, space } from '../theme';
import { api } from '../services/api';
import { useTheme } from '../store/useThemeStore';
import { useLanguage } from '../store/useLanguageStore';

interface SubscriptionPaywallModalProps {
  visible: boolean;
  onDismiss?: () => void;
  canDismiss?: boolean;
}

export default function SubscriptionPaywallModal({
  visible,
  onDismiss,
  canDismiss = false,
}: SubscriptionPaywallModalProps) {
  const { user, setUser, setTrial, logout } = useAuthStore();
  const { colors, mode } = useTheme();
  const { t } = useLanguage();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const isWeb = Platform.OS === 'web';
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);

  // Atualizar estado da conta a partir do servidor (usado em mobile nativo e pós-checkout web)
  const handleRefreshStatus = async () => {
    try {
      setIsRefreshing(true);
      const meRes = await api.get('/api/auth/me');
      if (meRes?.user) await setUser(meRes.user);
      if (meRes?.trial !== undefined) setTrial(meRes.trial);

      const isNowActive =
        meRes?.user?.subscriptionStatus === 'active' ||
        (meRes?.trial && !meRes.trial.isExpired);

      if (isNowActive) {
        Alert.alert(t('common.success'), t('subscription.statusRefreshedActive'));
        if (onDismiss) onDismiss();
      } else {
        Alert.alert(t('common.attention'), t('subscription.statusRefreshedInactive'));
      }
    } catch (error: any) {
      console.error('Erro ao atualizar estado da subscrição:', error);
      Alert.alert(t('common.error'), error.message || t('common.error'));
    } finally {
      setIsRefreshing(false);
    }
  };

  // Iniciar Checkout no Stripe (exclusivo para Web - conformidade App Store 3.1.1 / Google Play)
  const handleStripeCheckout = async () => {
    if (!isWeb) return;
    try {
      setIsLoading(true);
      const res = await api.post('/api/subscription/create-checkout');

      if (res.simulated) {
        if (__DEV__) {
          Alert.alert(
            t('profile.devModeTitle'),
            t('subscription.noStripeKeyPrompt'),
            [
              { text: t('common.cancel'), style: 'cancel' },
              { text: t('subscription.activateDemo'), onPress: handleSimulatePayment },
            ]
          );
        } else {
          Alert.alert(t('common.error'), res.message || t('common.error'));
        }
        return;
      }

      if (res.checkoutUrl) {
        const browserResult = await WebBrowser.openBrowserAsync(res.checkoutUrl);
        // Após o utilizador regressar do navegador Stripe, atualizar sessão
        const meRes = await api.get('/api/auth/me');
        if (meRes?.user) setUser(meRes.user);
        if (meRes?.trial) setTrial(meRes.trial);
      }
    } catch (error: any) {
      console.error('Erro no checkout Stripe:', error);
      Alert.alert(t('common.error'), error.message || t('common.error'));
    } finally {
      setIsLoading(false);
    }
  };

  // Abrir Portal de Faturação Stripe (exclusivo para Web)
  const handleOpenBillingPortal = async () => {
    if (!isWeb) return;
    try {
      setIsLoading(true);
      const res = await api.post('/api/subscription/portal');
      if (res.portalUrl) {
        await WebBrowser.openBrowserAsync(res.portalUrl);
      }
    } catch (error: any) {
      Alert.alert(t('profile.stripePortal'), error.message || t('common.error'));
    } finally {
      setIsLoading(false);
    }
  };

  // Simulação de Teste / Dev
  const handleSimulatePayment = async () => {
    try {
      setIsSimulating(true);
      const res = await api.post('/api/subscription/dev-simulate-payment');
      if (res.user) setUser(res.user);
      if (res.trial) setTrial(res.trial);
      Alert.alert(t('common.success'), t('profile.devSubscriptionActivated'));
      if (onDismiss) onDismiss();
    } catch (err: any) {
      Alert.alert(t('common.error'), err.message || t('common.error'));
    } finally {
      setIsSimulating(false);
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={() => {
        if (canDismiss && onDismiss) onDismiss();
      }}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          {canDismiss && onDismiss ? (
            <TouchableOpacity style={styles.closeBtn} onPress={onDismiss}>
              <Ionicons name="close" size={24} color={colors.muted} />
            </TouchableOpacity>
          ) : null}

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {isWeb ? (
              <>
                {/* Tag de Destaque */}
                <View style={styles.badge}>
                  <Ionicons name="shield-checkmark-outline" size={14} color={colors.accent} />
                  <Text style={styles.badgeText}>{t('subscription.proBadge')}</Text>
                </View>

                <Text style={styles.title}>{t('subscription.proTitle')}</Text>
                <Text style={styles.subtitle}>
                  {canDismiss
                    ? t('subscription.activeDesc')
                    : t('subscription.trialExpiredDesc')}
                </Text>

                {/* Cartão de Preço */}
                <View style={styles.pricingCard}>
                  <View style={styles.priceRow}>
                    <Text style={styles.priceAmount}>{t('subscription.pricePerMonth')}</Text>
                  </View>
                  <Text style={styles.priceNote}>{t('subscription.cancelAnytime')}</Text>
                </View>

                {/* Vantagens */}
                <View style={styles.featuresList}>
                  <View style={styles.featureItem}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.accent} />
                    <Text style={styles.featureText}>{t('subscription.featureUnlimitedStudents')}</Text>
                  </View>

                  <View style={styles.featureItem}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.accent} />
                    <Text style={styles.featureText}>{t('subscription.featureTemplates')}</Text>
                  </View>

                  <View style={styles.featureItem}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.accent} />
                    <Text style={styles.featureText}>{t('subscription.featureNutrition')}</Text>
                  </View>

                  <View style={styles.featureItem}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.accent} />
                    <Text style={styles.featureText}>{t('subscription.featureAssessments')}</Text>
                  </View>

                  <View style={styles.featureItem}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.accent} />
                    <Text style={styles.featureText}>{t('subscription.featureAI')}</Text>
                  </View>

                  <View style={styles.featureItem}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.accent} />
                    <Text style={styles.featureText}>{t('subscription.featureRetention')}</Text>
                  </View>
                </View>

                {/* Botão Primário: Checkout Stripe (apenas Web) */}
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={handleStripeCheckout}
                  disabled={isLoading || isSimulating}
                  activeOpacity={0.8}
                >
                  {isLoading ? (
                    <ActivityIndicator color={mode === 'dark' ? '#0B0D10' : '#FFFFFF'} size="small" />
                  ) : (
                    <>
                      <Ionicons name="card-outline" size={18} color={mode === 'dark' ? '#0B0D10' : '#FFFFFF'} />
                      <Text style={[styles.primaryBtnText, { color: mode === 'dark' ? '#0B0D10' : '#FFFFFF' }]}>
                        {t('subscription.activateStripe')}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <>
                {/* Vista Mobile Nativa (Conforme App Store 3.1.1 / Google Play: sem preços, links externos ou CTAs de pagamento) */}
                <View style={styles.badge}>
                  <Ionicons name="information-circle-outline" size={14} color={colors.accent} />
                  <Text style={styles.badgeText}>{t('subscription.nativeAccountBadge')}</Text>
                </View>

                <Text style={styles.title}>{t('subscription.nativeInactiveTitle')}</Text>
                <Text style={styles.subtitle}>{t('subscription.nativeInactiveDesc')}</Text>

                <View style={styles.nativeInfoCard}>
                  <Ionicons name="briefcase-outline" size={22} color={colors.accent} style={{ marginBottom: 8 }} />
                  <Text style={styles.nativeInfoText}>{t('subscription.nativeManagedOutsideNote')}</Text>
                </View>

                {/* Botão Primário Nativo: Atualizar Estado da Conta */}
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={handleRefreshStatus}
                  disabled={isRefreshing || isSimulating}
                  activeOpacity={0.8}
                >
                  {isRefreshing ? (
                    <>
                      <ActivityIndicator color={mode === 'dark' ? '#0B0D10' : '#FFFFFF'} size="small" />
                      <Text style={[styles.primaryBtnText, { color: mode === 'dark' ? '#0B0D10' : '#FFFFFF' }]}>
                        {t('subscription.refreshingStatus')}
                      </Text>
                    </>
                  ) : (
                    <>
                      <Ionicons name="refresh-outline" size={18} color={mode === 'dark' ? '#0B0D10' : '#FFFFFF'} />
                      <Text style={[styles.primaryBtnText, { color: mode === 'dark' ? '#0B0D10' : '#FFFFFF' }]}>
                        {t('subscription.refreshStatus')}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </>
            )}

            {/* Botão Secundário: Teste de Demonstração Dev */}
            {__DEV__ ? (
              <TouchableOpacity
                style={styles.devSimBtn}
                onPress={handleSimulatePayment}
                disabled={isLoading || isRefreshing || isSimulating}
              >
                {isSimulating ? (
                  <ActivityIndicator color={colors.accent} size="small" />
                ) : (
                  <Text style={styles.devSimBtnText}>{t('subscription.activateDemo')}</Text>
                )}
              </TouchableOpacity>
            ) : null}

            {/* Opções Auxiliares */}
            <View style={styles.footerOptions}>
              {isWeb && user?.stripeCustomerId ? (
                <TouchableOpacity
                  style={styles.footerBtn}
                  onPress={handleOpenBillingPortal}
                  disabled={isLoading}
                >
                  <Text style={styles.footerBtnText}>{t('subscription.manageBilling')}</Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity style={styles.footerBtn} onPress={handleLogout}>
                <Text style={[styles.footerBtnText, { color: colors.danger }]}>{t('subscription.logout')}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const getStyles = (colors: ColorScheme) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    padding: space.lg,
  },
  container: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    maxHeight: '90%',
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    overflow: 'hidden',
  },
  scrollContent: {
    padding: space.lg,
    alignItems: 'center',
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    zIndex: 10,
    padding: 6,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accentDim,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.full,
    marginBottom: 14,
  },
  badgeText: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
    maxWidth: 320,
  },
  pricingCard: {
    width: '100%',
    backgroundColor: colors.surface2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 20,
  },
  nativeInfoCard: {
    width: '100%',
    backgroundColor: colors.surface2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  nativeInfoText: {
    color: colors.text,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  priceAmount: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '800',
  },
  pricePeriod: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '600',
  },
  priceNote: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  featuresList: {
    width: '100%',
    gap: 12,
    marginBottom: 24,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  featureText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: colors.accent,
    paddingVertical: 14,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  primaryBtnText: {
    color: colors.bg,
    fontSize: 15,
    fontWeight: '700',
  },
  devSimBtn: {
    width: '100%',
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  devSimBtnText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  footerOptions: {
    flexDirection: 'row',
    gap: 20,
    marginTop: 4,
  },
  footerBtn: {
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  footerBtnText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
  },
});
