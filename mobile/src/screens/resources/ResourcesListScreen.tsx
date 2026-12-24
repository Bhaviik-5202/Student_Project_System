import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import {
  BookOpen,
  Download,
  FileText,
  Plus,
  UploadCloud,
  X,
} from 'lucide-react-native';
import { ScreenContainer, useSmartSafeInsets } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  InputField,
  LoadingState,
  SearchBar,
  SelectPickerField,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { hasPermission } from '../../config/roles';
import { resourceService } from '../../services/resourceService';
import { Resource } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';

const TYPE_FILTERS = ['All', 'document', 'template', 'video'];

export const ResourcesListScreen: React.FC = () => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const safe = useSmartSafeInsets();
  const navigation = useNavigation<any>();

  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');

  // Upload modal (Admin)
  const [uploadOpen, setUploadOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState('document');
  const [category, setCategory] = useState('Project Documentation');
  const [description, setDescription] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [pickedFile, setPickedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [uploading, setUploading] = useState(false);

  const canUpload = hasPermission(user?.role, 'upload_resource');

  const loadResources = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const data = await resourceService.getAll({ limit: 50 });
      setResources(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadResources(false);
  }, [loadResources]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resources.filter((r) => {
      if (typeFilter !== 'All' && (r.type || '').toLowerCase() !== typeFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        (r.category || '').toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q)
      );
    });
  }, [resources, search, typeFilter]);

  const handlePickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        if (asset.size && asset.size > 50 * 1024 * 1024) {
          Alert.alert('File Too Large', 'Maximum allowed file size is 50 MB.');
          return;
        }
        setPickedFile(asset);
        if (!title.trim()) {
          setTitle(asset.name.replace(/\.[^/.]+$/, ''));
        }
      }
    } catch (err) {
      Alert.alert('Picker Error', getErrorMessage(err));
    }
  };

  const handleUpload = async () => {
    if (!title.trim()) {
      Alert.alert('Validation', 'Resource title is required.');
      return;
    }
    if (!pickedFile && !externalUrl.trim()) {
      Alert.alert('Validation', 'Please pick a file or enter an external URL.');
      return;
    }

    setUploading(true);
    try {
      if (pickedFile) {
        const formData = new FormData();
        formData.append('title', title.trim());
        formData.append('type', type);
        formData.append('category', category.trim());
        formData.append('description', description.trim());
        formData.append('files', {
          uri: pickedFile.uri,
          name: pickedFile.name,
          type: pickedFile.mimeType || 'application/octet-stream',
        } as any);
        await resourceService.create(formData);
      } else {
        await resourceService.create({
          title: title.trim(),
          type,
          category: category.trim(),
          description: description.trim(),
          url: externalUrl.trim(),
        });
      }
      setUploadOpen(false);
      setTitle('');
      setDescription('');
      setExternalUrl('');
      setPickedFile(null);
      Alert.alert('Success', 'Resource published successfully.');
      await loadResources(true);
    } catch (err) {
      Alert.alert('Upload Failed', getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <ScreenContainer scroll={false}>
      <AppHeader
        title="Resources"
        subtitle="Documents, Templates & Guides"
      />

      <View style={styles.filterHeader}>
        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Search resources, templates..."
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {TYPE_FILTERS.map((t) => {
            const active = typeFilter === t;
            return (
              <TouchableOpacity
                key={t}
                onPress={() => setTypeFilter(t)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: active ? '#ffffff' : colors.textSecondary,
                    textTransform: 'capitalize',
                  }}
                >
                  {t}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading && resources.length === 0 ? (
        <LoadingState message="Loading resources..." />
      ) : error && resources.length === 0 ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => loadResources(false)} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item, idx) => (item._id || item.id || `${idx}`).toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadResources(true)}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <Card
              style={{ gap: 8 }}
              onPress={() =>
                navigation.navigate('ResourceDetails', {
                  id: item._id || item.id,
                  resource: item,
                })
              }
            >
              <View style={styles.rowBetween}>
                <View style={{ flexDirection: 'row', gap: 6, flex: 1, flexWrap: 'wrap' }}>
                  <Badge label={item.type || 'document'} tone="primary" />
                  <Badge label={item.category || 'General'} tone="neutral" />
                </View>
                <Badge label={(item.fileType || 'PDF').toUpperCase()} tone="info" />
              </View>

              <View style={styles.titleRow}>
                <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
                  <FileText size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: colors.text }} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                    {item.fileSize || '1.0 MB'} • {item.downloadsCount ?? 0} downloads
                  </Text>
                </View>
                <Download size={18} color={colors.primary} />
              </View>
            </Card>
          )}
          ListEmptyComponent={
            <EmptyState
              title="No resources found"
              message="Templates and reference documents will appear here."
              actionLabel={canUpload ? 'Upload Resource' : undefined}
              onAction={canUpload ? () => setUploadOpen(true) : undefined}
            />
          }
        />
      )}

      {canUpload && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setUploadOpen(true)}
          style={[styles.fab, { backgroundColor: colors.primary }]}
          accessibilityLabel="Upload resource"
        >
          <Plus size={22} color="#ffffff" strokeWidth={2.4} />
        </TouchableOpacity>
      )}

      {/* Admin Upload Modal */}
      <Modal visible={uploadOpen} transparent animationType="slide" onRequestClose={() => setUploadOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setUploadOpen(false)}>
          <Pressable
            style={[
              styles.sheet,
              {
                backgroundColor: colors.card,
                paddingBottom: Math.max(24, safe.bottom + 14),
              },
            ]}
            onPress={() => {}}
          >
            <View style={[styles.dragHandle, { backgroundColor: colors.border }]} />
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={styles.rowBetween}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text }}>
                  Upload Resource
                </Text>
                <TouchableOpacity onPress={() => setUploadOpen(false)}>
                  <X size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
              <InputField label="Title" required value={title} onChangeText={setTitle} placeholder="e.g. IEEE Project Report Template" />
              <SelectPickerField
                label="Resource Type"
                value={type}
                onSelect={setType}
                options={[
                  { label: 'Document', value: 'document' },
                  { label: 'Template', value: 'template' },
                  { label: 'Tutorial Video', value: 'video' },
                ]}
              />
              <InputField label="Category" value={category} onChangeText={setCategory} />
              <InputField
                label="Description"
                value={description}
                onChangeText={setDescription}
                multiline
                style={{ minHeight: 64, textAlignVertical: 'top' }}
              />
              <Button
                title={pickedFile ? `Selected: ${pickedFile.name}` : 'Pick File from Device'}
                variant="outline"
                onPress={handlePickFile}
                icon={<UploadCloud size={16} color={colors.primary} />}
                style={{ marginBottom: 10 }}
              />
              <InputField
                label="Or External Resource URL"
                value={externalUrl}
                onChangeText={setExternalUrl}
                placeholder="https://..."
                autoCapitalize="none"
              />
              <Button title="Publish Resource" onPress={handleUpload} loading={uploading} />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  filterHeader: { paddingHorizontal: 14, paddingTop: 12 },
  chipRow: { gap: 8, paddingBottom: 10 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  listContent: { padding: 14, paddingTop: 4, paddingBottom: 88, gap: 11 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f172a',
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(2,6,23,0.55)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20, paddingTop: 10, maxHeight: '88%' },
  dragHandle: { width: 38, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 10 },
});
