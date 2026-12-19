// Public OAuth identifiers. Keep clients in the aiNavLog Google Cloud project.
module.exports = ({ config }) => {
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ||
    '528769301349-3ibvaq5b5hosb61pifeajub6rlnpl2gm.apps.googleusercontent.com';
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ||
    '528769301349-618vkiba9gqff82qmj8ppefrd3a249ui.apps.googleusercontent.com';
  for (const id of [webClientId, iosClientId]) {
    if (id && !/^528769301349-[a-z0-9-]+\.apps\.googleusercontent\.com$/.test(id)) {
      throw new Error('Expected an OAuth client from the aiNavLog Google Cloud project (528769301349)');
    }
  }
  if (iosClientId === webClientId) {
    throw new Error('Use the iOS OAuth client ID for the callback. The Web client ID is the token audience.');
  }
  const plugins = [...config.plugins];
  if (iosClientId) {
    plugins.push(['react-native-nitro-google-signin', {
      iosUrlScheme: iosClientId.split('.').reverse().join('.'),
    }]);
  }
  return { ...config, plugins, extra: { ...config.extra, google: { webClientId, iosClientId } } };
};
