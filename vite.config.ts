import { defineConfig } from 'vite';

// GitHub Pages 배포 시 저장소 이름 경로를 사용하기 위해 상대 경로로 빌드
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 1500 },
});
