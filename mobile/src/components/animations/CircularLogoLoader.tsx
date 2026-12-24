import React from 'react';
import { SPS3DLoader, SPS3DLoaderProps } from './SPS3DLoader';

/**
 * CircularLogoLoader
 * Delegates to the new custom `SPS3DLoader` component so all existing imports
 * render the unified 3D gyroscopic SPS logo loader across the mobile app.
 */
export const CircularLogoLoader: React.FC<SPS3DLoaderProps> = (props) => (
  <SPS3DLoader {...props} />
);
