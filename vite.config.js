import {defineConfig} from 'vite';
export default defineConfig({base:'./',build:{rollupOptions:{output:{manualChunks:{ethers:['ethers'],react:['react','react-dom'],qr:['qrcode']}}}}});
