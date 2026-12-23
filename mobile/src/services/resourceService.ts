import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Linking, Platform } from 'react-native';
import { API_BASE_URL } from '../config/env';
import { secureStorage } from '../utils/secureStorage';
import { apiDelete, apiGet, apiPost, apiPut } from './api';
import { ApiResponse, Resource } from '../types';

export const resourceService = {
  async getAll(params: Record<string, string | number> = {}): Promise<Resource[]> {
    const res = await apiGet<ApiResponse<Resource[]>>('/resources', { params });
    return Array.isArray(res.data) ? res.data : [];
  },

  async getById(id: string): Promise<Resource> {
    const res = await apiGet<ApiResponse<Resource>>(`/resources/${id}`);
    return res.data;
  },

  async create(payload: FormData | Partial<Resource>): Promise<ApiResponse<Resource | Resource[]>> {
    const isFormData = typeof FormData !== 'undefined' && payload instanceof FormData;
    return apiPost('/resources', payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
      timeout: 60000,
    });
  },

  async update(id: string, payload: Partial<Resource>): Promise<ApiResponse<Resource>> {
    return apiPut(`/resources/${id}`, payload);
  },

  async remove(id: string): Promise<ApiResponse<null>> {
    return apiDelete(`/resources/${id}`);
  },

  async preview(id: string): Promise<ApiResponse<Resource>> {
    return apiGet(`/resources/${id}/preview`);
  },

  /**
   * Real Android-compatible authenticated file download with progress callback
   * and native share/open sheet via expo-sharing.
   */
  async downloadResource(
    resource: Resource,
    onProgress?: (progress: number) => void
  ): Promise<{ uri: string; fileName: string }> {
    const id = resource._id || resource.id;
    if (!id) {
      throw new Error('Resource identifier is missing.');
    }

    // External URL resources can be opened directly if needed, or downloaded via backend redirect
    if (resource.url && /^https?:\/\//i.test(resource.url) && resource.type === 'video') {
      await Linking.openURL(resource.url);
      return { uri: resource.url, fileName: resource.title };
    }

    const token = await secureStorage.getToken();
    if (!token) {
      throw new Error('Authentication required to download files.');
    }

    const safeBase = (resource.title || 'document').replace(/[^a-zA-Z0-9_-]/g, '_');
    const ext = (resource.fileType || 'pdf').replace(/^\./, '').toLowerCase();
    const fileName = `${safeBase}.${ext}`;
    const downloadUrl = `${API_BASE_URL}/resources/${id}/download`;

    if (Platform.OS === 'web') {
      const authedUrl = `${downloadUrl}?token=${encodeURIComponent(token)}`;
      await Linking.openURL(authedUrl);
      if (onProgress) onProgress(1);
      return { uri: authedUrl, fileName };
    }

    const baseDir = FileSystem.documentDirectory || FileSystem.cacheDirectory;
    if (!baseDir) {
      throw new Error('Device storage directory is unavailable.');
    }
    const targetUri = `${baseDir}${fileName}`;

    const downloadResumable = FileSystem.createDownloadResumable(
      downloadUrl,
      targetUri,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      (progressEvent) => {
        if (onProgress && progressEvent.totalBytesExpectedToWrite > 0) {
          onProgress(
            progressEvent.totalBytesWritten / progressEvent.totalBytesExpectedToWrite
          );
        }
      }
    );

    const result = await downloadResumable.downloadAsync();
    if (!result || result.status >= 400) {
      throw new Error(`Download failed with status ${result?.status ?? 'unknown'}.`);
    }

    if (onProgress) onProgress(1);

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(result.uri, {
        dialogTitle: `Open or Save ${fileName}`,
      });
    }

    return { uri: result.uri, fileName };
  },
};
