import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "motion", test: /node_modules.*(framer-motion|motion-dom|motion-utils)/ },
            { name: "firebase", test: /node_modules[\/](@firebase|firebase)/ },
            { name: "react", priority: 10, test: /node_modules[\/](react|react-dom|scheduler)[\/]/ },
          ],
        },
      },
    },
  },
});
