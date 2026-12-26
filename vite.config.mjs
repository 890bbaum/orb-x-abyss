export default {
  base: './',
  build: {
    assetsInlineLimit: 10000000,
    modulePreload: false,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 5000,
  },
  test: { include: ['tests/**/*.test.ts'] },
}
