import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Download, FileText, Trash2 } from 'lucide-react-native';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AppHeader } from '../../components/AppHeader';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingState,
  ProgressBar,
} from '../../components/UI';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { hasPermission } from '../../config/roles';
import { resourceService } from '../../services/resourceService';
import { Resource } from '../../types';
import { getErrorMessage } from '../../utils/errorHandler';
import { formatDate } from '../../utils/formatters';

type Props = NativeStackScreenProps<any, 'ResourceDetails'>;

export const ResourceDetailsScreen: React.FC<Props> = ({ route, navigation }) => {
  const { id, resource: initialResource } = route.params || {};
  const { user } = useAuth();
  const { colors } = useTheme();
  const canDelete = hasPermission(user?.role, 'delete_resource');

  const [resource, setResource] = useState<Resource | null>(initialResource || null);
  const [loading, setLoading] = useState(!initialResource);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    resourceService
      .getById(id)
      .then((data) => {
        if (data) setResource(data);
      })
      .catch((err) => {
        if (!resource) setError(getErrorMessage(err));
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownload = async () => {
    if (!resource) return;
    setDownloading(true);
    setProgress(0);
    try {
      const res = await resourceService.downloadResource(resource, (pct) => {
        setProgress(Math.round(pct * 100));
      });
      Alert.alert('Download Complete', `Saved ${res.fileName}`);
    } catch (err) {
      Alert.alert('Download Failed', getErrorMessage(err));
    } finally {
      setDownloading(false);
    }
  };

  const handleDelete = () => {
    if (!resource) return;
    Alert.alert('Delete Resource', `Permanently delete "${resource.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await resourceService.remove(resource._id || resource.id || id);
            navigation.goBack();
          } catch (err) {
            Alert.alert('Error', getErrorMessage(err));
          }
        },
      },
    ]);
  };

  const uploaderName =
    resource?.uploadedBy && typeof resource.uploadedBy === 'object'
      ? resource.uploadedBy.name
      : 'Administrator';

  return (
    <ScreenContainer scroll={false}>
      <AppHeader title="Resource Details" showBack />
      {loading ? (
        <LoadingState message="Loading resource..." />
      ) : error && !resource ? (
        <View style={{ padding: 16 }}>
          <ErrorState message={error} onRetry={() => navigation.goBack()} />
        </View>
      ) : resource ? (
        <ScreenContainer edges={['left', 'right', 'bottom']}>
          <Card style={{ gap: 12 }}>
            <View style={styles.badgeRow}>
              <Badge label={resource.type || 'document'} tone="primary" />
              <Badge label={resource.category || 'General'} tone="purple" />
              <Badge label={(resource.fileType || 'PDF').toUpperCase()} tone="info" />
            </View>

            <View style={styles.titleRow}>
              <View style={[styles.iconBox, { backgroundColor: colors.primarySoft }]}>
                <FileText size={24} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 19, fontWeight: '900', color: colors.text }}>
                  {resource.title}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                  Uploaded by {uploaderName} • {formatDate(resource.createdAt)}
                </Text>
              </View>
            </View>

            <Text style={{ fontSize: 14, color: colors.textSecondary, lineHeight: 20 }}>
              {resource.description || 'No additional description provided.'}
            </Text>

            <View style={styles.metaGrid}>
              <View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textMuted }}>
                  SIZE
                </Text>
                <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>
                  {resource.fileSize || '1.0 MB'}
                </Text>
              </View>
              <View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textMuted }}>
                  DOWNLOADS
                </Text>
                <Text style={{ fontSize: 14, fontWeight: '800', color: colors.text }}>
                  {resource.downloadsCount ?? 0}
                </Text>
              </View>
            </View>

            {downloading && (
              <View style={{ gap: 6 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
                  Downloading... {progress}%
                </Text>
                <ProgressBar value={progress} />
              </View>
            )}

            <Button
              title={downloading ? 'Downloading...' : 'Download & Open File'}
              onPress={handleDownload}
              loading={downloading}
              icon={<Download size={16} color="#ffffff" />}
            />

            {canDelete && (
              <Button
                title="Delete Resource"
                variant="danger"
                onPress={handleDelete}
                icon={<Trash2 size={16} color="#ffffff" />}
              />
            )}
          </Card>
        </ScreenContainer>
      ) : null}
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  metaGrid: { flexDirection: 'row', gap: 32, paddingVertical: 8 },
});
