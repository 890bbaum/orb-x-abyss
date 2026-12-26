export default {
  base: './',
  build: {
    assetsInlineLimit: 10000000,
    modulePreload: false,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 5000,
  },
  test: { testTimeout: 30000, include: ['tests/**/*.test.ts'] },
}
