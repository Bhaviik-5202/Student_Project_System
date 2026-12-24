import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import {
  AlertCircle,
  Check,
  ChevronDown,
  Inbox,
  RefreshCw,
  Search,
  X,
} from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { useSmartSafeInsets } from './ScreenContainer';
import { useKeyboardInset } from '../hooks/useKeyboard';
import { formatStatusLabel, getInitials, resolveMediaUrl } from '../utils/formatters';
import { SPS3DLoader } from './animations';

/* ─── Card ──────────────────────────────────────────────────────── */
export const Card: React.FC<{ children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }> = ({
  children,
  style,
  onPress,
}) => {
  const { colors } = useTheme();
  const cardStyle = [
    styles.card,
    { backgroundColor: colors.card, borderColor: colors.border },
    style,
  ];
  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.8} onPress={onPress} style={cardStyle}>
        {children}
      </TouchableOpacity>
    );
  }
  return <View style={cardStyle}>{children}</View>;
};

/* ─── Badge & StatusBadge ───────────────────────────────────────── */
export type BadgeTone = 'primary' | 'success' | 'warning' | 'error' | 'info' | 'purple' | 'neutral';

export const Badge: React.FC<{ label: string; tone?: BadgeTone }> = ({
  label,
  tone = 'neutral',
}) => {
  const { colors } = useTheme();
  const toneMap: Record<BadgeTone, { bg: string; fg: string }> = {
    primary: { bg: colors.primarySoft, fg: colors.primary },
    success: { bg: colors.successSoft, fg: colors.success },
    warning: { bg: colors.warningSoft, fg: colors.warning },
    error: { bg: colors.errorSoft, fg: colors.error },
    info: { bg: colors.infoSoft, fg: colors.info },
    purple: { bg: colors.purpleSoft, fg: colors.purple },
    neutral: { bg: colors.surface, fg: colors.textSecondary },
  };
  const palette = toneMap[tone] || toneMap.neutral;
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.badgeText, { color: palette.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
};

export const StatusBadge: React.FC<{ status?: string | null }> = ({ status }) => {
  const normalized = (status || '').toLowerCase();
  let tone: BadgeTone = 'neutral';
  if (['completed', 'active', 'approved', 'ready', 'success'].includes(normalized)) {
    tone = 'success';
  } else if (['in_progress', 'ongoing', 'assigned', 'upcoming', 'scheduled'].includes(normalized)) {
    tone = 'primary';
  } else if (['planning', 'proposed', 'pending', 'under_review', 'on_hold', 'warning'].includes(normalized)) {
    tone = 'warning';
  } else if (['cancelled', 'rejected', 'inactive', 'failed', 'error'].includes(normalized)) {
    tone = 'error';
  }
  return <Badge label={formatStatusLabel(status)} tone={tone} />;
};

/* ─── Button ────────────────────────────────────────────────────── */
interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'outline';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  style,
}) => {
  const { colors } = useTheme();
  const isDisabled = disabled || loading;

  const bg =
    variant === 'primary'
      ? colors.primary
      : variant === 'danger'
        ? colors.error
        : variant === 'secondary'
          ? colors.surface
          : 'transparent';

  const textColor =
    variant === 'primary' || variant === 'danger'
      ? '#ffffff'
      : colors.text;

  const borderColor = variant === 'outline' ? colors.border : 'transparent';

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={onPress}
      disabled={isDisabled}
      style={[
        styles.button,
        {
          backgroundColor: bg,
          borderColor,
          borderWidth: variant === 'outline' ? 1 : 0,
          opacity: isDisabled ? 0.6 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {icon}
          <Text style={[styles.buttonText, { color: textColor }]}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
};

/* ─── InputField ────────────────────────────────────────────────── */
interface InputFieldProps extends TextInputProps {
  label?: string;
  error?: string;
  required?: boolean;
  rightElement?: React.ReactNode;
}

export type InputFieldRef = React.ComponentRef<typeof TextInput>;

export const InputField = React.forwardRef<InputFieldRef, InputFieldProps>(
  ({ label, error, required, rightElement, style, ...rest }, ref) => {
    const { colors } = useTheme();
    return (
      <View style={styles.fieldGroup}>
        {label && (
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
            {label}
            {required ? <Text style={{ color: colors.error }}> *</Text> : null}
          </Text>
        )}
        <View
          style={[
            styles.inputWrapper,
            {
              backgroundColor: colors.inputBg,
              borderColor: error ? colors.error : colors.border,
            },
          ]}
        >
          <TextInput
            ref={ref}
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.text }, style]}
            {...rest}
          />
          {rightElement}
        </View>
        {error ? (
          <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
        ) : null}
      </View>
    );
  }
);

InputField.displayName = 'InputField';

/* ─── SelectPickerField ─────────────────────────────────────────── */
export interface SelectOption {
  label: string;
  value: string;
  subtitle?: string;
}

interface SelectPickerFieldProps {
  label?: string;
  placeholder?: string;
  value: string;
  options: SelectOption[];
  onSelect: (value: string) => void;
  required?: boolean;
  error?: string;
  disabled?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const SelectPickerField: React.FC<SelectPickerFieldProps> = ({
  label,
  placeholder = 'Select an option',
  value,
  options,
  onSelect,
  required,
  error,
  disabled,
  compact = false,
  style,
}) => {
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const keyboard = useKeyboardInset();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const selectedOption = options.find((o) => o.value === value);
  const filtered = search.trim()
    ? options.filter((o) =>
        o.label.toLowerCase().includes(search.toLowerCase()) ||
        (o.subtitle || '').toLowerCase().includes(search.toLowerCase())
      )
    : options;

  return (
    <View style={[styles.fieldGroup, compact && styles.fieldGroupCompact, style]}>
      {label && (
        <Text
          style={[
            styles.fieldLabel,
            compact && styles.fieldLabelCompact,
            { color: compact ? colors.textMuted : colors.textSecondary },
          ]}
        >
          {label}
          {required ? <Text style={{ color: colors.error }}> *</Text> : null}
        </Text>
      )}
      <TouchableOpacity
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[
          styles.selectTrigger,
          compact && styles.selectTriggerCompact,
          {
            backgroundColor: colors.inputBg,
            borderColor: error ? colors.error : colors.border,
            borderWidth: compact ? 1.25 : 1,
            opacity: disabled ? 0.6 : 1,
          },
        ]}
      >
        <Text
          style={{
            color: selectedOption ? colors.text : colors.textMuted,
            fontSize: 14,
            flex: 1,
          }}
          numberOfLines={1}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </Text>
        <ChevronDown size={18} color={colors.textMuted} />
      </TouchableOpacity>
      {error ? (
        <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
      ) : null}

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable
          ref={keyboard.containerRef}
          onLayout={keyboard.onContainerLayout}
          collapsable={false}
          style={[
            styles.modalBackdrop,
            { paddingBottom: keyboard.isKeyboardVisible ? keyboard.effectiveInset : 0 },
          ]}
          onPress={() => setOpen(false)}
        >
          <Pressable
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.card,
                maxHeight: keyboard.isKeyboardVisible ? '88%' : '76%',
                paddingBottom: keyboard.isKeyboardVisible
                  ? 12
                  : Math.max(20, safe.bottom + 12),
              },
            ]}
            onPress={() => {}}
          >
            <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {label || 'Select Option'}
              </Text>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {options.length > 6 && (
              <View
                style={[
                  styles.searchBox,
                  { backgroundColor: colors.inputBg, borderColor: colors.border },
                ]}
              >
                <Search size={16} color={colors.textMuted} />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search..."
                  placeholderTextColor={colors.textMuted}
                  style={[styles.searchInput, { color: colors.text }]}
                />
              </View>
            )}

            <FlatList
              data={filtered}
              keyExtractor={(item, idx) => `${item.value}-${idx}`}
              style={{ maxHeight: 360 }}
              renderItem={({ item }) => {
                const isSelected = item.value === value;
                return (
                  <TouchableOpacity
                    style={[
                      styles.optionRow,
                      {
                        borderBottomColor: colors.divider,
                        backgroundColor: isSelected ? colors.primarySoft : 'transparent',
                      },
                    ]}
                    onPress={() => {
                      onSelect(item.value);
                      setSearch('');
                      setOpen(false);
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: isSelected ? '700' : '500',
                          color: isSelected ? colors.primary : colors.text,
                        }}
                      >
                        {item.label}
                      </Text>
                      {item.subtitle ? (
                        <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                          {item.subtitle}
                        </Text>
                      ) : null}
                    </View>
                    {isSelected && <Check size={18} color={colors.primary} />}
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                <Text style={{ padding: 20, textAlign: 'center', color: colors.textMuted }}>
                  No options match your search.
                </Text>
              }
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

/* ─── SearchBar ─────────────────────────────────────────────────── */
export const SearchBar: React.FC<{
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}> = ({ value, onChangeText, placeholder = 'Search...' }) => {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.searchBar,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <Search size={18} color={colors.textMuted} strokeWidth={2} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={[styles.searchInput, { color: colors.text }]}
        returnKeyType="search"
      />
      {value.length > 0 && (
        <TouchableOpacity
          onPress={() => onChangeText('')}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Clear search"
        >
          <X size={16} color={colors.textMuted} />
        </TouchableOpacity>
      )}
    </View>
  );
};

/* ─── States: Loading, Empty, Error ─────────────────────────────── */
export const LoadingState: React.FC<{ message?: string; compact?: boolean }> = ({
  message = 'Loading...',
  compact = false,
}) => {
  return <SPS3DLoader message={message} compact={compact} />;
};

export const EmptyState: React.FC<{
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({
  title = 'Nothing here yet',
  message = 'No matching records were found.',
  actionLabel,
  onAction,
}) => {
  const { colors } = useTheme();
  return (
    <Card style={styles.stateCard}>
      <View style={[styles.stateIconCircle, { backgroundColor: colors.surface }]}>
        <Inbox size={26} color={colors.textMuted} />
      </View>
      <Text style={[styles.stateTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.stateSubtitle, { color: colors.textMuted }]}>{message}</Text>
      {actionLabel && onAction ? (
        <Button
          title={actionLabel}
          onPress={onAction}
          variant="secondary"
          style={{ marginTop: 12 }}
        />
      ) : null}
    </Card>
  );
};

export const ErrorState: React.FC<{
  message?: string;
  onRetry?: () => void;
}> = ({ message = 'Unable to load data.', onRetry }) => {
  const { colors } = useTheme();
  return (
    <Card style={styles.stateCard}>
      <View style={[styles.stateIconCircle, { backgroundColor: colors.errorSoft }]}>
        <AlertCircle size={26} color={colors.error} />
      </View>
      <Text style={[styles.stateTitle, { color: colors.text }]}>Something went wrong</Text>
      <Text style={[styles.stateSubtitle, { color: colors.textMuted }]}>{message}</Text>
      {onRetry ? (
        <Button
          title="Try Again"
          onPress={onRetry}
          icon={<RefreshCw size={15} color="#ffffff" />}
          style={{ marginTop: 12 }}
        />
      ) : null}
    </Card>
  );
};

/* ─── SectionHeader ─────────────────────────────────────────────── */
export const SectionHeader: React.FC<{
  title: string;
  actionText?: string;
  onAction?: () => void;
}> = ({ title, actionText, onAction }) => {
  const { colors } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
      {actionText && onAction ? (
        <TouchableOpacity onPress={onAction}>
          <Text style={[styles.sectionAction, { color: colors.primary }]}>{actionText}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

/* ─── StatCard ──────────────────────────────────────────────────── */
export const StatCard: React.FC<{
  title: string;
  value: string | number;
  icon: React.ReactNode;
  tintBg: string;
  subtitle?: string;
  onPress?: () => void;
}> = ({ title, value, icon, tintBg, subtitle, onPress }) => {
  const { colors } = useTheme();
  return (
    <Card onPress={onPress} style={styles.statCard}>
      <View style={[styles.statIcon, { backgroundColor: tintBg }]}>{icon}</View>
      <Text style={[styles.statValue, { color: colors.text }]} numberOfLines={1}>
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: colors.textSecondary }]} numberOfLines={1}>
        {title}
      </Text>
      {subtitle ? (
        <Text style={[styles.statSub, { color: colors.textMuted }]} numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </Card>
  );
};

/* ─── ProgressBar ───────────────────────────────────────────────── */
export const ProgressBar: React.FC<{ value: number; color?: string; height?: number }> = ({
  value,
  color,
  height = 8,
}) => {
  const { colors } = useTheme();
  const clamped = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <View style={[styles.progressTrack, { backgroundColor: colors.surface, height }]}>
      <View
        style={[
          styles.progressFill,
          { width: `${clamped}%`, backgroundColor: color || colors.primary, height },
        ]}
      />
    </View>
  );
};

/* ─── Avatar ────────────────────────────────────────────────────── */
const ADMIN_AVATAR = require('../../assets/admin-avatar.jpg');

export const Avatar: React.FC<{
  name?: string | null;
  uri?: string | null;
  role?: string | null;
  size?: number;
}> = ({ name, uri, role, size = 44 }) => {
  const { colors } = useTheme();
  if (role === 'admin') {
    return (
      <Image
        source={ADMIN_AVATAR}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        resizeMode="cover"
      />
    );
  }
  const resolved = resolveMediaUrl(uri);
  if (resolved) {
    return (
      <Image
        source={{ uri: resolved }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        resizeMode="cover"
      />
    );
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: colors.primary, fontWeight: '800', fontSize: size * 0.36 }}>
        {getInitials(name)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 15,
    shadowColor: '#0f172a',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.15,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 14,
  },
  buttonText: {
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldGroupCompact: {
    marginBottom: 10,
  },
  fieldLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  fieldLabelCompact: {
    fontSize: 11.5,
    textTransform: 'none',
    letterSpacing: 0.2,
    marginBottom: 4,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 50,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    paddingVertical: 10,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  selectTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 50,
  },
  selectTriggerCompact: {
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 45,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingTop: 10,
    paddingBottom: 24,
    maxHeight: '78%',
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: {
    fontSize: 16.5,
    fontWeight: '800',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: 14,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 16,
    height: 46,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  stateText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
  },
  stateCard: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 20,
  },
  stateIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  stateTitle: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  stateSubtitle: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 9,
    marginTop: 8,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.15,
  },
  sectionAction: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  statCard: {
    flex: 1,
    minWidth: '46%',
    padding: 14,
    borderRadius: 18,
  },
  statIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  statSub: {
    fontSize: 11,
    marginTop: 2,
  },
  progressTrack: {
    width: '100%',
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    borderRadius: 999,
  },
});
