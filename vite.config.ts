import { reactRouter } from '@react-router/dev/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [reactRouter()],
  build: {
    // Keeps the licence notices of GSAP and React in the built files.
    rolldownOptions: { output: { comments: { legal: true } } },
  },
});
