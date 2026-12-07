import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// JSX lives in .js files (a Create React App habit), so treat .js as JSX everywhere
export default defineConfig({
    plugins: [ react({ include: /\.(js|jsx)$/ }) ],
    esbuild: { loader: 'jsx', include: /src\/.*\.jsx?$/, exclude: [] },
    optimizeDeps: { esbuildOptions: { loader: { '.js': 'jsx' } } },
    // Keep the REACT_APP_ names so existing .env files and the Render settings still work
    envPrefix: [ 'VITE_', 'REACT_APP_' ],
    server: { port: 3000, strictPort: true },
    preview: { port: 3000 },
    // Same output folder as before, so the Render publish directory doesn't change
    build: { outDir: 'build', sourcemap: false },
    test: { environment: 'jsdom', globals: false }
});
