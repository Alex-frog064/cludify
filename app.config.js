module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins || []),
    'expo-image',
    'expo-splash-screen',
    [
      'expo-location',
      {
        locationWhenInUsePermission: 'Qualify usa tu ubicación para mostrarla en el mapa o establecer tu zona de servicio.',
      },
    ],
  ],
});
