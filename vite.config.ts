import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";

export default defineConfig({
  plugins: [cloudflare()],
  build: {
    chunkSizeWarningLimit: 720,
  },
  environments: {
    client: {
      build: {
        rolldownOptions: {
          input: {
            main: "index.html",
            showcase: "showcase.html",
          },
          output: {
            codeSplitting: {
              groups: [
                {
                  name: "three-vendor",
                  test: /[\\/]node_modules[\\/]three[\\/]/,
                  priority: 30,
                },
                {
                  name: "campus-scenery",
                  test: /[\\/]src3d[\\/](campusArchitecture|kendallQuad|surroundings|gibson|campusTrees|campusBirds)\.js$/,
                  priority: 20,
                },
                {
                  name: "campus-interiors",
                  test: /[\\/]src3d[\\/](academicInteriors|roomDesign|indoorLife|indoorStories)\.js$/,
                  priority: 15,
                },
              ],
            },
          },
        },
      },
    },
  },
});
