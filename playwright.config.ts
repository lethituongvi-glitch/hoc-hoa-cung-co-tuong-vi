import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  reporter: 'list',
  workers: 1,
  use: { baseURL: 'http://localhost:4173' },
  webServer: [
    {
      // Bản không cấu hình Supabase (học sinh làm bài cục bộ)
      command: 'npm run build && npm run preview',
      url: 'http://localhost:4173',
      reuseExistingServer: true,
      timeout: 120_000,
      // Biến rỗng ghi đè .env.local để test không bao giờ ghi vào Supabase thật.
      env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' },
    },
    {
      // Bản có Supabase giả (mọi request được Playwright mock)
      command: 'npx vite build --outDir dist-mock && npx vite preview --outDir dist-mock --port 4174 --bypass-lock',
      url: 'http://localhost:4174',
      reuseExistingServer: true,
      timeout: 120_000,
      env: {
        VITE_SUPABASE_URL: 'http://mock.supabase.test',
        VITE_SUPABASE_ANON_KEY: 'anon-test-key',
      },
    },
  ],
});
