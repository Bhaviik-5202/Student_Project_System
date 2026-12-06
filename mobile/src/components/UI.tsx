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
import { formatStatusLabel, getInitials, resolveMediaUrl } from '../utils/formatters';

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

export const InputField: React.FC<InputFieldProps> = ({
  label,
  error,
  required,
  rightElement,
  style,
  ...rest
}) => {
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
};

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
}) => {
  const { colors } = useTheme();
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
    <View style={styles.fieldGroup}>
      {label && (
        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
          {label}
          {required ? <Text style={{ color: colors.error }}> *</Text> : null}
        </Text>
      )}
      <TouchableOpacity
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[
          styles.selectTrigger,
          {
            backgroundColor: colors.inputBg,
            borderColor: error ? colors.error : colors.border,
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
        <Pressable style={styles.modalBackdrop} onPress={() => setOpen(false)}>
          <Pressable
            style={[styles.modalSheet, { backgroundColor: colors.card }]}
            onPress={() => {}}
          >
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
      <Search size={18} color={colors.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={[styles.searchInput, { color: colors.text }]}
        returnKeyType="search"
      />
      {value.length > 0 && (
        <TouchableOpacity onPress={() => onChangeText('')}>
          <X size={16} color={colors.textMuted} />
        </TouchableOpacity>
      )}
    </View>
  );
};

/* ─── States: Loading, Empty, Error ─────────────────────────────── */
export const LoadingState: React.FC<{ message?: string }> = ({
  message = 'Loading...',
}) => {
  const { colors } = useTheme();
  return (
    <View style={styles.centerState}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={[styles.stateText, { color: colors.textMuted }]}>{message}</Text>
    </View>
  );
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
export const Avatar: React.FC<{
  name?: string | null;
  uri?: string | null;
  size?: number;
}> = ({ name, uri, size = 44 }) => {
  const { colors } = useTheme();
  const resolved = resolveMediaUrl(uri);
  if (resolved) {
    return (
      <Image
        source={{ uri: resolved }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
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
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#0f172a',
    shadowOpacity: 0.04,
    shadowRadius: 8,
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
    letterSpacing: 0.2,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  input: {
    flex: 1,
    fontSize: 14,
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
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 24,
    maxHeight: '75%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    margin: 14,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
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
    marginBottom: 10,
    marginTop: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  sectionAction: {
    fontSize: 13,
    fontWeight: '700',
  },
  statCard: {
    flex: 1,
    minWidth: '46%',
    padding: 14,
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
