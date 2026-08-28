const baseConfig = require('./app.json').expo;

module.exports = ({ config }) => ({
  ...config,
  ...baseConfig,
  extra: {
    ...config.extra,
    ...baseConfig.extra,
    // SUPABASE_* is kept as a compatibility fallback for the current .env.
    // New environments should use the EXPO_PUBLIC_* names in .env.example.
    supabaseUrl:
      process.env.EXPO_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL,
    supabasePublishableKey:
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
      process.env.SUPABASE_PUBLISHABLE_KEY,
  },
});
